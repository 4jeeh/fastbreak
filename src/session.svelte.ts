import { clone } from './model'
import type { Book, Play } from './model'

export class Session {
  book = $state<Book>()
  online = $state(false)
  saving = $state(false)
  message = $state('')
  history = $state<Play[][]>([])
  future = $state<Play[][]>([])
  private remote?: Book

  listen() {
    const events = new EventSource('/api/events')
    events.onopen = () => {this.online = true}
    events.onerror = () => {this.online = false}
    events.onmessage = event => {
      const incoming: Book = JSON.parse(event.data)
      if (this.saving) this.remote = incoming
      else this.receive(incoming)
    }
    return () => events.close()
  }

  private receive(incoming: Book) {
    if (this.book && incoming.revision <= this.book.revision) return
    this.history = []
    this.future = []
    this.book = incoming
  }

  async change(update: (plays: Play[]) => void, mode: 'edit' | 'undo' | 'redo' = 'edit') {
    if (!this.book || this.saving || !this.online) return false
    const before = this.book
    const next = clone(before)
    update(next.plays)
    if (JSON.stringify(next.plays) === JSON.stringify(before.plays)) return true
    this.saving = true
    this.message = ''
    this.book = next
    try {
      const response = await fetch('/api/book',{
        method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(next)
      })
      if (response.status === 409) {
        this.receive(await response.json())
        this.message = 'Tab lain baru saja menyimpan. Periksa perubahan terbaru, lalu ulangi suntinganmu.'
        return false
      }
      if (!response.ok) throw new Error('Penyimpanan gagal')
      this.book = await response.json()
      if (mode === 'undo') {
        this.history.pop()
        this.future.push(before.plays)
      } else {
        if (mode === 'redo') this.future.pop()
        else this.future = []
        this.history = [...this.history.slice(-39), before.plays]
      }
      return true
    } catch {
      this.book = before
      this.message = 'Perubahan gagal disimpan. Periksa server dan ruang penyimpanan, lalu coba lagi.'
      return false
    } finally {
      this.saving = false
      if (this.remote) this.receive(this.remote)
      this.remote = undefined
    }
  }

  undo(redo = false) {
    const last = (redo ? this.future : this.history).at(-1)
    if (last) void this.change(list => list.splice(0,list.length,...clone(last)),redo?'redo':'undo')
  }
}
