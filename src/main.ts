import { mount } from 'svelte'
import '@fontsource-variable/figtree'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import './style.css'
import App from './App.svelte'

const root = document.getElementById('app')
if (!root) throw new Error('Elemen aplikasi tidak ditemukan')
mount(App, { target: root })
