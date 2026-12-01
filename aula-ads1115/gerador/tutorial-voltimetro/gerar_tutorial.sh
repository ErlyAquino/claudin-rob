#!/usr/bin/env bash
# Tutorial do ADS1115 (voltimetro no Uno e no ESP32): figuras (matplotlib) -> DOCX (docx-js) -> ODT e PDF (LibreOffice).
# Uso: bash gerar_tutorial.sh
# Fontes: tutorial.js (texto), figuras.py (diagramas proprios), sketches em ../../codigo
#         e esquemas Fritzing em ../../esquemas/saida/*.png  (regenerar:  cd ../../esquemas && python esquemas.py).
# Antes da 1a vez: (cd .. && npm install)
# No Windows (Git Bash): SOFFICE_BIN="/c/Program Files/LibreOffice/program/soffice.com" bash gerar_tutorial.sh
set -e
cd "$(dirname "$0")"
(cd ../../../python-dados && uv run python ../aula-ads1115/gerador/tutorial-voltimetro/figuras.py)
NODE_PATH=../node_modules node tutorial.js
cd ../../saida
NOME=Tutorial-ADS1115-Voltimetro
"${SOFFICE_BIN:-soffice}" --headless --convert-to odt "$NOME.docx" >/dev/null
"${SOFFICE_BIN:-soffice}" --headless --convert-to 'pdf:writer_pdf_Export' "$NOME.docx" >/dev/null
ls -la "$NOME".*
