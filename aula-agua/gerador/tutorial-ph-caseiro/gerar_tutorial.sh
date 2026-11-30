#!/usr/bin/env bash
# Tutorial da calibracao caseira do pH-4502C: DOCX (docx-js) -> ODT e PDF (LibreOffice). Sem figuras.
# Uso: bash gerar_tutorial.sh
# No Windows (Git Bash): SOFFICE_BIN="/c/Program Files/LibreOffice/program/soffice.com" bash gerar_tutorial.sh
set -e
cd "$(dirname "$0")"
NODE_PATH=../node_modules node tutorial.js
cd ../../saida
NOME=Tutorial-pH-4502C-Calibracao-Caseira
"${SOFFICE_BIN:-soffice}" --headless --convert-to odt "$NOME.docx" >/dev/null
"${SOFFICE_BIN:-soffice}" --headless --convert-to 'pdf:writer_pdf_Export' "$NOME.docx" >/dev/null
ls -la "$NOME".*
