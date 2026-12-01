// html2canvas 1.x no interpreta los colores CSS modernos que genera Tailwind 4.
// La conversión se limita a la copia del recibo; la pantalla conserva su diseño.
export function preparePdfColors(document, receipt) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  const toRgb = (color) => {
    if (!color || color === 'none' || !/(?:oklch|oklab|lch|lab|color)\(/i.test(color)) return color;
    if (cache.has(color)) return cache.get(color);
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
    const converted = `rgba(${r}, ${g}, ${b}, ${a / 255})`;
    cache.set(color, converted);
    return converted;
  };
  const elements = new Set([document.documentElement, document.body, receipt, ...receipt.querySelectorAll('*')]);
  for (let parent = receipt.parentElement; parent; parent = parent.parentElement) elements.add(parent);
  const properties = ['color', 'background-color', 'border-top-color', 'border-right-color',
    'border-bottom-color', 'border-left-color', 'outline-color', 'text-decoration-color', 'fill', 'stroke'];
  // Leer antes de escribir evita alterar la herencia al convertir los descendientes.
  const styles = [...elements].map(element => {
    const computed = document.defaultView.getComputedStyle(element);
    return [element, properties.map(property => [property, toRgb(computed.getPropertyValue(property))]),
      ['box-shadow', 'text-shadow', 'background-image'].map(property => [property,
        computed.getPropertyValue(property).replace(/(?:oklch|oklab|lch|lab|color)\([^)]*\)/gi, toRgb)])];
  });
  for (const [element, colors, effects] of styles) {
    for (const [property, value] of [...colors, ...effects]) {
      if (value) element.style.setProperty(property, value, 'important');
    }
  }
}
