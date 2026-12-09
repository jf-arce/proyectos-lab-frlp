# Informe de Práctica Supervisada

| Archivo | Contenido |
|---------|-----------|
| `Informe-PS-Portal-Proyectos-Lab.docx` / `.pdf` | Entregable |
| `contenido.md` | Texto del informe |
| `generar.js` | Arma el .docx, exporta el PDF y numera los índices |
| `diagramas/` | Fuentes Graphviz (`.dot`) y PlantUML (`.puml`) con sus PNG |
| `capturas/` | Capturas de la aplicación |

## Regenerar

Requiere Node, LibreOffice y poppler-utils. El paquete `docx` se instala fuera del monorepo para no sumarlo a sus dependencias:

```bash
npm install --prefix /tmp/informe-deps docx@9
NODE_PATH=/tmp/informe-deps/node_modules node docs/informe-ps/generar.js
```

Los diagramas se regeneran con `dot -Tpng archivo.dot -o archivo.png` y `java -jar plantuml.jar archivo.puml`.

El texto se edita en `contenido.md`. El documento declara Times New Roman; si no está instalada, el PDF se genera con Liberation Serif, que tiene las mismas métricas.

## Pendiente

- Completar el legajo de Joaquín Botteri en la carátula (`generar.js`, función `portada`) o directamente en el .docx.
