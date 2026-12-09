// Genera el informe en .docx y .pdf a partir de contenido.md.
// Requiere el paquete docx, LibreOffice y poppler-utils. Ver README.md.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const d = require('docx');

const DIR = __dirname;
const SALIDA = 'Informe-PS-Portal-Proyectos-Lab';
const FUENTE = 'Times New Roman';
const ANCHO = 8788; // ancho útil en twips (A4 con márgenes 3 y 2,5 cm)
const AZUL = '0E4680';

const fuente = fs.readFileSync(path.join(DIR, 'contenido.md'), 'utf8').split('\n');

function runs(texto, base = {}) {
  return texto
    .split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/)
    .filter(Boolean)
    .map((t) => {
      if (t.startsWith('**')) return new d.TextRun({ ...base, text: t.slice(2, -2), bold: true });
      if (t.startsWith('*')) return new d.TextRun({ ...base, text: t.slice(1, -1), italics: true });
      if (t.startsWith('`'))
        return new d.TextRun({ ...base, text: t.slice(1, -1), font: 'Liberation Mono', size: (base.size ?? 24) - 3 });
      return new d.TextRun({ ...base, text: t });
    });
}

// Con direcciones largas el justificado abre huecos entre palabras.
const P = (texto, opts = {}) =>
  new d.Paragraph({
    children: runs(texto),
    alignment: texto.includes('`http') ? d.AlignmentType.LEFT : undefined,
    ...opts,
  });

const borde = { style: d.BorderStyle.SINGLE, size: 4, color: '808080' };
const bordes = { top: borde, bottom: borde, left: borde, right: borde };

function celda(texto, ancho, { encabezado = false, unir = false, span, negrita = false } = {}) {
  return new d.TableCell({
    width: { size: ancho, type: d.WidthType.DXA },
    columnSpan: span,
    borders: bordes,
    margins: { top: 40, bottom: 40, left: 90, right: 90 },
    shading: encabezado ? { type: d.ShadingType.CLEAR, fill: 'DCE5F0', color: 'auto' } : undefined,
    children: [
      new d.Paragraph({
        style: 'Celda',
        keepNext: unir,
        children: runs(texto, { size: 20, bold: encabezado || negrita }),
      }),
    ],
  });
}

function tabla(filas, porcentajes, titulo) {
  const anchos = porcentajes.map((p) => Math.floor((ANCHO * p) / 100));
  anchos[anchos.length - 1] += ANCHO - anchos.reduce((a, b) => a + b, 0);
  const corta = filas.length <= 10;
  const rows = filas.map((f, i) => {
    const unir = corta && i < filas.length - 1;
    return new d.TableRow({
      cantSplit: true,
      tableHeader: i === 0,
      children: f.map((c, j) => celda(c, anchos[j], { encabezado: i === 0, unir, negrita: titulo === 'ficha' && j === 0 })),
    });
  });
  return new d.Table({ width: { size: ANCHO, type: d.WidthType.DXA }, columnWidths: anchos, rows });
}

function ficha(titulo, filas) {
  const anchos = [1900, ANCHO - 1900];
  return new d.Table({
    width: { size: ANCHO, type: d.WidthType.DXA },
    columnWidths: anchos,
    rows: [
      new d.TableRow({ cantSplit: true, children: [celda(titulo, ANCHO, { encabezado: true, unir: true, span: 2 })] }),
      ...filas.map(
        (f, i) =>
          new d.TableRow({
            cantSplit: true,
            children: f.map((c, j) => celda(c, anchos[j], { negrita: j === 0, unir: i < filas.length - 1 })),
          }),
      ),
    ],
  });
}

function medidas(buf) {
  if (buf.readUInt32BE(0) === 0x89504e47) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  let i = 2;
  while (i < buf.length) {
    const marca = buf[i + 1];
    if (marca >= 0xc0 && marca <= 0xc2) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error('Imagen no reconocida');
}

function imagen(archivo, anchoCm, extra = {}) {
  const data = fs.readFileSync(path.resolve(DIR, archivo));
  const [w, h] = medidas(data);
  const width = Math.round(anchoCm * 37.795);
  return new d.Paragraph({
    style: 'Figura',
    ...extra,
    children: [
      new d.ImageRun({
        type: archivo.endsWith('.png') ? 'png' : 'jpg',
        data,
        transformation: { width, height: Math.round((width * h) / w) },
        altText: { name: path.basename(archivo), title: path.basename(archivo), description: path.basename(archivo) },
      }),
    ],
  });
}

const leyenda = (tipo, n, texto, extra = {}) =>
  new d.Paragraph({
    style: 'Leyenda',
    ...extra,
    children: [new d.TextRun(`${tipo} `), new d.SimpleField(`SEQ ${tipo} \\* ARABIC`, String(n)), new d.TextRun(`. ${texto}`)],
  });

// Lee contenido.md y arma los bloques de las dos secciones.
function construir(paginas) {
  const prelim = [];
  const cuerpo = [];
  let destino = prelim;
  const titulos = [];
  const figuras = [];
  const tablas = [];
  const num = [0, 0, 0];
  let marcaIndices = 0;
  let enCuerpo = false;

  const filasDesde = (i) => {
    const filas = [];
    while (i < fuente.length && fuente[i].startsWith('|')) {
      filas.push(fuente[i].slice(1, -1).split(/ \| |^ | $/).map((c) => c.trim()).filter((c) => c !== ''));
      i++;
    }
    return [filas, i];
  };

  for (let i = 0; i < fuente.length; i++) {
    const l = fuente[i];
    let m;
    if (!l.trim()) continue;
    if ((m = l.match(/^(#\*|##|#) (.*)$/))) {
      const [, marca, texto] = m;
      if (marca === '#' && !enCuerpo) {
        enCuerpo = true;
        destino = cuerpo;
      }
      const nivel = marca === '##' ? 2 : 1;
      let etiqueta = texto;
      if (marca === '#') {
        num[0]++;
        num[1] = 0;
        etiqueta = `${num[0]} ${texto}`;
      } else if (marca === '##') {
        num[1]++;
        etiqueta = `${num[0]}.${num[1]} ${texto}`;
      }
      const id = `_Toc${titulos.length}`;
      titulos.push({ etiqueta, nivel, id });
      destino.push(
        new d.Paragraph({
          heading: nivel === 1 ? d.HeadingLevel.HEADING_1 : d.HeadingLevel.HEADING_2,
          numbering: marca === '#*' ? undefined : { reference: 'titulos', level: nivel - 1 },
          pageBreakBefore: texto.startsWith('Anexo A'),
          children: [new d.Bookmark({ id, children: [new d.TextRun(texto)] })],
        }),
      );
    } else if (l === '{indices}') {
      marcaIndices = destino.length;
    } else if ((m = l.match(/^\{tabla: (.*) \| ([\d,]+)\}$/))) {
      const [filas, fin] = filasDesde(i + 1);
      i = fin - 1;
      tablas.push(`Tabla ${tablas.length + 1}. ${m[1]}`);
      destino.push(leyenda('Tabla', tablas.length, m[1], { keepNext: true }));
      destino.push(tabla(filas, m[2].split(',').map(Number)));
      destino.push(new d.Paragraph({ style: 'Separador' }));
    } else if ((m = l.match(/^\{ficha: (.*)\}$/))) {
      const [filas, fin] = filasDesde(i + 1);
      i = fin - 1;
      destino.push(ficha(m[1], filas));
      destino.push(new d.Paragraph({ style: 'Separador' }));
    } else if ((m = l.match(/^\{figura: (\S+) \| (.*) \| ([\d.]+)\}$/))) {
      figuras.push(`Figura ${figuras.length + 1}. ${m[2]}`);
      destino.push(imagen(m[1], Number(m[3]), { keepNext: true }));
      destino.push(leyenda('Figura', figuras.length, m[2]));
    } else if ((m = l.match(/^\{formula: (.*)\}$/))) {
      destino.push(P(m[1], { style: 'Formula' }));
    } else if ((m = l.match(/^\{referencia: (.*)\}$/))) {
      destino.push(P(m[1], { style: 'Referencia' }));
    } else if (l === '```') {
      const codigo = [];
      while (fuente[++i] !== '```') codigo.push(fuente[i]);
      codigo.forEach((c, j) =>
        destino.push(
          new d.Paragraph({
            style: 'Codigo',
            keepNext: j < codigo.length - 1,
            spacing: j === codigo.length - 1 ? { after: 160 } : undefined,
            children: [new d.TextRun(c || ' ')],
          }),
        ),
      );
    } else if (l.startsWith('- ')) {
      destino.push(P(l.slice(2), { numbering: { reference: 'vinetas', level: 0 } }));
    } else {
      destino.push(P(l));
    }
  }

  const entradas = (lista) =>
    lista.map((title) => ({ title, level: 3, page: paginas[title] ?? '00' }));
  const rotulo = (t) => new d.Paragraph({ style: 'RotuloIndice', pageBreakBefore: true, children: [new d.TextRun(t)] });
  const indices = [
    rotulo('Índice general'),
    new d.TableOfContents('Índice general', {
      hyperlink: true,
      headingStyleRange: '1-2',
      beginDirty: false,
      cachedEntries: titulos.map((t) => ({
        title: t.etiqueta,
        level: t.nivel,
        page: paginas[t.etiqueta] ?? '00',
        href: t.id,
      })),
    }),
    rotulo('Índice de figuras'),
    new d.TableOfContents('Índice de figuras', {
      captionLabelIncludingNumbers: 'Figura',
      beginDirty: false,
      cachedEntries: entradas(figuras),
    }),
    new d.Paragraph({ style: 'RotuloIndice', children: [new d.TextRun('Índice de tablas')] }),
    new d.TableOfContents('Índice de tablas', {
      captionLabelIncludingNumbers: 'Tabla',
      beginDirty: false,
      cachedEntries: entradas(tablas),
    }),
  ];
  prelim.splice(marcaIndices, 0, ...indices);
  return { prelim, cuerpo, titulos, figuras, tablas };
}

const centrado = (texto, size, extra = {}) =>
  new d.Paragraph({
    style: 'Portada',
    spacing: { before: extra.before ?? 0, after: extra.after ?? 0 },
    children: [new d.TextRun({ text: texto, size: size * 2, bold: extra.bold, color: extra.color })],
  });

const portada = () => [
  imagen('../../frontend/public/images/utn-logo.png', 7, { spacing: { after: 360 } }),
  centrado('Universidad Tecnológica Nacional', 16, { bold: true }),
  centrado('Facultad Regional La Plata', 14),
  centrado('Ingeniería en Sistemas de Información', 14),
  centrado('Informe Final de Práctica Supervisada', 16, { before: 1100, bold: true }),
  centrado('Portal de Gestión de Proyectos de Laboratorio', 22, { before: 360, bold: true, color: AZUL }),
  centrado('Publicación de proyectos y postulación en línea para alumnos de la facultad', 13, { before: 160 }),
  centrado('Autores', 12, { before: 1300, bold: true }),
  centrado('José Francisco Arce Varriano (legajo 31063)', 12),
  centrado('Joaquín Botteri (legajo [Legajo])', 12),
  centrado('Tutor', 12, { before: 240, bold: true }),
  centrado('Ricardo Martín Jorge', 12),
  centrado('5.º año. La Plata, diciembre de 2026', 12, { before: 1000 }),
];

const titulo = (size, before, after) => ({
  run: { font: FUENTE, size: size * 2, bold: true, color: '000000' },
  paragraph: { spacing: { before, after }, keepNext: true, alignment: d.AlignmentType.LEFT },
});

const estilo = (id, paragraph, run = {}) => ({ id, name: id, basedOn: 'Normal', quickFormat: true, paragraph, run });

function documento({ prelim, cuerpo }) {
  const pagina = {
    size: { width: 11906, height: 16838 },
    margin: { top: 1417, right: 1417, bottom: 1417, left: 1701, header: 709, footer: 709 },
  };
  const encabezado = new d.Header({
    children: [
      new d.Paragraph({
        style: 'Encabezado',
        border: { bottom: { style: d.BorderStyle.SINGLE, size: 6, color: AZUL, space: 4 } },
        children: [new d.TextRun('Portal de Gestión de Proyectos de Laboratorio · UTN FRLP')],
      }),
    ],
  });
  const pie = new d.Footer({
    children: [new d.Paragraph({ style: 'Portada', children: [new d.TextRun({ children: [d.PageNumber.CURRENT] })] })],
  });
  const seccion = (formatType, children) => ({
    properties: { page: { ...pagina, pageNumbers: { start: 1, formatType } } },
    headers: { default: encabezado },
    footers: { default: pie },
    children,
  });
  const derecha = [{ type: d.TabStopType.RIGHT, position: ANCHO, leader: d.LeaderType.DOT }];

  return new d.Document({
    title: 'Informe Final de Práctica Supervisada: Portal de Gestión de Proyectos de Laboratorio',
    creator: 'José Francisco Arce Varriano, Joaquín Botteri',
    styles: {
      default: {
        document: {
          run: { font: FUENTE, size: 24, language: { value: 'es-AR' } },
          paragraph: { spacing: { line: 360, lineRule: 'auto', after: 120 }, alignment: d.AlignmentType.JUSTIFIED },
        },
        heading1: titulo(16, 360, 200),
        heading2: titulo(14, 240, 120),
      },
      paragraphStyles: [
        estilo('Celda', { spacing: { line: 240, after: 0 }, alignment: d.AlignmentType.LEFT }, { size: 20 }),
        estilo('Separador', { spacing: { line: 240, after: 0 } }, { size: 16 }),
        estilo('Figura', { alignment: d.AlignmentType.CENTER, spacing: { line: 240, before: 120, after: 60 } }),
        estilo('Leyenda', { alignment: d.AlignmentType.CENTER, spacing: { line: 240, before: 60, after: 160 } }, { size: 20, italics: true }),
        estilo('Formula', { alignment: d.AlignmentType.CENTER }, { italics: true, size: 22 }),
        estilo('Referencia', { alignment: d.AlignmentType.LEFT, indent: { left: 567, hanging: 567 } }),
        estilo('Codigo', { alignment: d.AlignmentType.LEFT, spacing: { line: 240, after: 0 }, indent: { left: 284 } }, { font: 'Liberation Mono', size: 17 }),
        estilo('Portada', { alignment: d.AlignmentType.CENTER, spacing: { line: 276, after: 0 } }),
        estilo('Encabezado', { alignment: d.AlignmentType.RIGHT, spacing: { line: 240, after: 0 } }, { size: 18, color: '555555' }),
        estilo('RotuloIndice', { alignment: d.AlignmentType.LEFT, spacing: { before: 240, after: 160 }, keepNext: true }, { size: 32, bold: true }),
        { id: 'TOC3', name: 'toc 3', basedOn: 'Normal', run: { size: 21 }, paragraph: { spacing: { line: 240, after: 20 }, tabStops: derecha, alignment: d.AlignmentType.LEFT } },
        { id: 'TOC1', name: 'toc 1', basedOn: 'Normal', run: { size: 22, bold: true }, paragraph: { spacing: { line: 240, before: 40, after: 0 }, tabStops: derecha, alignment: d.AlignmentType.LEFT } },
        { id: 'TOC2', name: 'toc 2', basedOn: 'Normal', run: { size: 20 }, paragraph: { spacing: { line: 228, after: 0 }, indent: { left: 440 }, tabStops: derecha, alignment: d.AlignmentType.LEFT } },
      ],
    },
    numbering: {
      config: [
        {
          reference: 'titulos',
          levels: [
            { level: 0, format: d.LevelFormat.DECIMAL, text: '%1', suffix: d.LevelSuffix.SPACE },
            { level: 1, format: d.LevelFormat.DECIMAL, text: '%1.%2', suffix: d.LevelSuffix.SPACE },
          ],
        },
        {
          reference: 'vinetas',
          levels: [
            {
              level: 0,
              format: d.LevelFormat.BULLET,
              text: '•',
              alignment: d.AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 714, hanging: 357 }, spacing: { after: 60 } } },
            },
          ],
        },
      ],
    },
    sections: [
      { properties: { page: pagina }, children: portada() },
      seccion(d.NumberFormat.LOWER_ROMAN, prelim),
      seccion(d.NumberFormat.DECIMAL, cuerpo),
    ],
  });
}

const romano = (n) => ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'][n - 1];

// Ubica cada título y leyenda en el PDF para escribir los números de página de los índices.
function ubicar(pdf, { titulos, figuras, tablas }) {
  const hojas = execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' })
    .split('\f')
    .map((h) => h.split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => !/\.{4,}/.test(x)));
  const primera = hojas.findIndex((h) => h.includes('1 Introducción'));
  const numero = (h) => (h >= primera ? String(h - primera + 1) : romano(h));
  const paginas = {};
  const buscar = (lista, desde) => {
    let h = desde;
    for (const e of lista) {
      const inicio = e.slice(0, 40);
      const hallada = hojas.findIndex((x, k) => k >= h && x.some((linea) => linea.startsWith(inicio)));
      if (hallada < 0) throw new Error(`No se encontró en el PDF: ${e}`);
      h = hallada;
      paginas[e] = numero(h);
    }
  };
  const resumen = titulos.filter((t) => t.etiqueta === 'Resumen').map((t) => t.etiqueta);
  buscar(resumen, 1);
  buscar(titulos.filter((t) => t.etiqueta !== 'Resumen').map((t) => t.etiqueta), primera);
  buscar(figuras, primera);
  buscar(tablas, primera);
  return paginas;
}

async function generar(paginas, destino) {
  const partes = construir(paginas);
  const docx = path.join(destino, `${SALIDA}.docx`);
  fs.writeFileSync(docx, await d.Packer.toBuffer(documento(partes)));
  execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', destino, docx], { stdio: 'ignore' });
  return { partes, pdf: path.join(destino, `${SALIDA}.pdf`) };
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'informe-'));
  const borrador = await generar({}, tmp);
  const paginas = ubicar(borrador.pdf, borrador.partes);
  const final = await generar(paginas, DIR);
  const verificadas = ubicar(final.pdf, final.partes);
  const corridas = Object.keys(paginas).filter((k) => paginas[k] !== verificadas[k]);
  fs.rmSync(tmp, { recursive: true });
  if (corridas.length) throw new Error(`Páginas de índice desfasadas: ${corridas.join('; ')}`);
  console.log(execFileSync('pdfinfo', [final.pdf], { encoding: 'utf8' }).match(/Pages:.*/)[0]);
})();
