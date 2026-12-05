#!/usr/bin/env bash
# Usado pelo servico systemd --user "app" da maquina do evento (recebe PORT, HOST e DATA_DIR).
set -e
cd "$(dirname "$0")"
export NODE_ENV=production
exec node server/index.js
