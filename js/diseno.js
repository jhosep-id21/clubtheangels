// El diseño se aplica antes de dibujar la página, sin reiniciar la demo.
(() => {
  const root = document.documentElement
  const key = 'club.diseno'
  const url = new URL(location.href)
  let saved
  try { saved = localStorage.getItem(key) } catch { /* Almacenamiento bloqueado */ }
  const initial = url.searchParams.get('diseno') || saved
  root.dataset.design = initial === 'club' ? 'club' : 'wireframe'

  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div')
    bar.className = 'design-bar'
    bar.innerHTML = `<div role="group" aria-label="Diseño del prototipo">
      <span>Diseño</span>
      <button type="button" data-mode="wireframe">Wireframe</button>
      <button type="button" data-mode="club">Institucional</button>
    </div>`
    document.body.prepend(bar)
    const buttons = bar.querySelectorAll('button')
    const links = document.querySelectorAll('a[href="demo.html"], a[href="index.html"]')
    function apply(mode) {
      root.dataset.design = mode
      for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.mode === mode))
      // Al abrir los HTML directamente, cada archivo puede tener su propio almacenamiento.
      for (const link of links) {
        const dest = new URL(link.href)
        dest.searchParams.set('diseno', mode)
        link.href = dest.href
      }
      try { localStorage.setItem(key, mode) } catch { /* Los enlaces conservan el modo */ }
      const current = new URL(location.href)
      if (current.searchParams.has('diseno') && current.searchParams.get('diseno') !== mode) {
        current.searchParams.set('diseno', mode)
        try { history.replaceState(history.state, '', current) } catch { /* file: puede restringir el historial */ }
      }
    }
    for (const button of buttons) button.onclick = () => apply(button.dataset.mode)
    apply(root.dataset.design)
  })
})()
