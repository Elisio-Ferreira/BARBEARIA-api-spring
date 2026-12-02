// Lê uma foto escolhida pelo usuário, recorta no centro em quadrado e reduz (padrão 400x400, JPEG).
// Assim o envio é leve e o rosto aparece bem no círculo. Devolve { blob, dataUrl }.
const LIMITE_ORIGINAL = 8 * 1024 * 1024

export async function prepararFoto(arquivo, lado = 400) {
  if (!arquivo.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem (JPG ou PNG).')
  if (arquivo.size > LIMITE_ORIGINAL) throw new Error('A imagem é muito grande. Use uma de até 8 MB.')
  const url = URL.createObjectURL(arquivo)
  try {
    const img = await new Promise((ok, erro) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => erro(new Error('Não foi possível ler esta imagem. Tente um JPG ou PNG.'))
      i.src = url
    })
    const lado0 = Math.min(img.naturalWidth, img.naturalHeight)
    const sx = (img.naturalWidth - lado0) / 2
    const sy = (img.naturalHeight - lado0) / 2
    const c = document.createElement('canvas'); c.width = lado; c.height = lado
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, lado, lado) // PNG transparente fica com fundo branco
    ctx.drawImage(img, sx, sy, lado0, lado0, 0, 0, lado, lado)
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85))
    if (!blob) throw new Error('Não foi possível preparar a imagem.')
    return { blob, dataUrl: c.toDataURL('image/jpeg', 0.85) }
  } finally { URL.revokeObjectURL(url) }
}
