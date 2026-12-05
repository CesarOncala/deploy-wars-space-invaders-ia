# Publica na maquina do evento (dupla08). Requer o atalho "startwars" em ~/.ssh/config.
# Uso: powershell -ExecutionPolicy Bypass -File tools/deploy.ps1
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$pkg = Join-Path $env:TEMP 'startwars.tgz'
$sshOpts = @('-o', 'BatchMode=yes', '-o', 'ConnectTimeout=20', '-o', 'ServerAliveInterval=10', '-o', 'ServerAliveCountMax=3')
npm test
if ($LASTEXITCODE) { throw 'Testes falharam: deploy cancelado.' }
tar -czf $pkg --exclude=node_modules --exclude='*.db*' package.json package-lock.json start.sh server public deploy README.md
scp @sshOpts $pkg startwars:/tmp/startwars-dupla08.tgz
if ($LASTEXITCODE) { throw 'Falha ao enviar o pacote.' }
# ~/data (placar) nao e tocado.
ssh @sshOpts startwars "set -e; cd ~/app; tar -xzf /tmp/startwars-dupla08.tgz; rm /tmp/startwars-dupla08.tgz; sed -i 's/\r$//' start.sh; chmod +x start.sh; npm ci --omit=dev --no-audit --no-fund >/dev/null 2>&1; systemctl --user restart app; sleep 3; systemctl --user is-active app; curl -s -o /dev/null -w 'HTTP %{http_code}\n' http://127.0.0.1:3008/"
if ($LASTEXITCODE) { throw 'Falha na etapa remota.' }
Remove-Item $pkg
Write-Host 'Publicado: https://dupla08.184-194-31-153.sslip.io/'
