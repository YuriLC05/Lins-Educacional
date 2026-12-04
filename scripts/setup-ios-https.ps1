param(
  [string]$IpAddress
)

$ErrorActionPreference = 'Stop'
$repositoryRoot = Split-Path -Parent $PSScriptRoot
$certificateDirectory = Join-Path $repositoryRoot '.local-https'
$profileDirectory = Join-Path $certificateDirectory 'ios-profile'
$personalStore = 'Cert:\CurrentUser\My'
$rootSubject = 'CN=LINS Local Testing CA'

New-Item -ItemType Directory -Path $profileDirectory -Force | Out-Null

if (-not $IpAddress) {
  $address = Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object {
      $_.AddressState -eq 'Preferred' -and
      $_.IPAddress -notlike '127.*' -and
      $_.IPAddress -notlike '169.254.*'
    } |
    Select-Object -First 1
  if (-not $address) {
    throw 'Não encontrei um endereço IPv4 local. Informe um endereço com -IpAddress.'
  }
  $IpAddress = $address.IPAddress
}

$parsedAddress = $null
if (-not [System.Net.IPAddress]::TryParse($IpAddress, [ref]$parsedAddress) -or $parsedAddress.AddressFamily -ne [System.Net.Sockets.AddressFamily]::InterNetwork) {
  throw "Endereço IPv4 inválido: $IpAddress"
}

$ca = Get-ChildItem $personalStore |
  Where-Object { $_.Subject -eq $rootSubject -and $_.HasPrivateKey -and $_.NotAfter -gt (Get-Date).AddDays(30) } |
  Sort-Object NotAfter -Descending |
  Select-Object -First 1

if (-not $ca) {
  $ca = New-SelfSignedCertificate `
    -Type Custom `
    -Subject $rootSubject `
    -CertStoreLocation $personalStore `
    -KeyAlgorithm RSA `
    -KeyLength 2048 `
    -HashAlgorithm SHA256 `
    -KeyUsage CertSign, CRLSign, DigitalSignature `
    -KeyUsageProperty Sign `
    -KeyExportPolicy NonExportable `
    -NotAfter (Get-Date).AddYears(5) `
    -TextExtension @('2.5.29.19={critical}{text}ca=1&pathlength=1')
}

$pfxPath = Join-Path $certificateDirectory 'server.pfx'
$passwordPath = Join-Path $certificateDirectory 'server-password.txt'
$addressPath = Join-Path $certificateDirectory 'lan-ip.txt'
$thumbprintPath = Join-Path $certificateDirectory 'server-thumbprint.txt'
$oldAddress = if (Test-Path $addressPath) { (Get-Content $addressPath -Raw).Trim() } else { '' }
$oldThumbprint = if (Test-Path $thumbprintPath) { (Get-Content $thumbprintPath -Raw).Trim() } else { '' }
$leaf = if ($oldThumbprint) {
  Get-ChildItem $personalStore |
    Where-Object { $_.Thumbprint -eq $oldThumbprint -and $_.HasPrivateKey -and $_.NotAfter -gt (Get-Date).AddDays(1) } |
    Select-Object -First 1
} else {
  $null
}

if ($oldAddress -ne $IpAddress -or -not $leaf -or -not (Test-Path $pfxPath) -or -not (Test-Path $passwordPath)) {
  $leaf = New-SelfSignedCertificate `
    -Type Custom `
    -Subject 'CN=LINS Local Test Server' `
    -CertStoreLocation $personalStore `
    -Signer $ca `
    -KeyAlgorithm RSA `
    -KeyLength 2048 `
    -HashAlgorithm SHA256 `
    -KeyUsage DigitalSignature, KeyEncipherment `
    -KeyExportPolicy Exportable `
    -NotAfter (Get-Date).AddMonths(6) `
    -TextExtension @(
      "2.5.29.17={text}IPAddress=$IpAddress&DNS=localhost",
      '2.5.29.37={text}1.3.6.1.5.5.7.3.1',
      '2.5.29.19={critical}{text}ca=0'
    )
  $password = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
  $securePassword = ConvertTo-SecureString -String $password -AsPlainText -Force
  Export-PfxCertificate -Cert $leaf -FilePath $pfxPath -Password $securePassword -ChainOption EndEntityCertOnly -Force | Out-Null
  Set-Content -Path $passwordPath -Value $password -NoNewline -Encoding ascii
  Set-Content -Path $addressPath -Value $IpAddress -NoNewline -Encoding ascii
  Set-Content -Path $thumbprintPath -Value $leaf.Thumbprint -NoNewline -Encoding ascii
  if ($oldThumbprint -and $oldThumbprint -ne $leaf.Thumbprint) {
    $oldCertificatePath = Join-Path $personalStore $oldThumbprint
    if (Test-Path $oldCertificatePath) {
      Remove-Item -Path $oldCertificatePath -Confirm:$false
    }
  }
}

$rootCertificatePath = Join-Path $certificateDirectory 'lins-local-ca.cer'
[System.IO.File]::WriteAllBytes($rootCertificatePath, $ca.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Cert))
$rootCertificateBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($rootCertificatePath))
$profile = @"
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>PayloadContent</key>
      <data>$rootCertificateBase64</data>
      <key>PayloadDescription</key>
      <string>Certificate for testing LINS on the local Wi-Fi network.</string>
      <key>PayloadDisplayName</key>
      <string>LINS Local Testing CA</string>
      <key>PayloadIdentifier</key>
      <string>com.lins.local-testing.root</string>
      <key>PayloadType</key>
      <string>com.apple.security.root</string>
      <key>PayloadUUID</key>
      <string>$([guid]::NewGuid().ToString().ToUpperInvariant())</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
    </dict>
  </array>
  <key>PayloadDisplayName</key>
  <string>LINS iPhone Test Certificate</string>
  <key>PayloadIdentifier</key>
  <string>com.lins.ios-test-profile</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadScope</key>
  <string>User</string>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>$([guid]::NewGuid().ToString().ToUpperInvariant())</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
"@
[System.IO.File]::WriteAllText((Join-Path $profileDirectory 'lins-local-ca.mobileconfig'), $profile)

Write-Output "IP local: $IpAddress"
Write-Output "Perfil: http://${IpAddress}:5174/lins-local-ca.mobileconfig"
Write-Output "Aplicativo: https://${IpAddress}:5175"
Write-Output 'Execute npm run ios:profile e npm run dev:ios em terminais separados.'
