$ErrorActionPreference = 'Stop'
$env:LINS_IOS_HTTPS = '1'
npm run dev
exit $LASTEXITCODE
