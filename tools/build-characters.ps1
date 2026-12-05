# Gera os avatares dos personagens a partir de "Sprite Personagens/*.png".
# Cada imagem tem 4 poses lado a lado (andando, pulando, de lado, de frente) sobre fundo transparente.
# Saida: public/assets/characters/<id>/pose0..3.png + public/assets/characters/characters.json
# Uso: powershell -ExecutionPolicy Bypass -File tools/build-characters.ps1
param(
  [string]$Source = (Join-Path $PSScriptRoot '..\Sprite Personagens'),
  [string]$Dest = (Join-Path $PSScriptRoot '..\public\assets\characters'),
  [int]$Height = 280
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class PoseSplitter {
  // Separa as poses de uma folha e salva cada uma recortada, so com os pixels daquela pose.
  public static int SplitAndSave(Bitmap bmp, int poses, int outH, string[] paths) {
    int w = bmp.Width, h = bmp.Height;
    var data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
    int stride = data.Stride;
    var px = new byte[stride * h];
    Marshal.Copy(data.Scan0, px, 0, px.Length);
    bmp.UnlockBits(data);
    Func<int, int, bool> on = (x, y) => px[y * stride + x * 4 + 3] > 24;

    // 1) Perfil de colunas e centros das poses (k-means 1D ponderado).
    var col = new double[w];
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) if (on(x, y)) col[x]++;
    int l = 0; while (l < w - 1 && col[l] == 0) l++;
    int r = w - 1; while (r > 0 && col[r] == 0) r--;
    var c = new double[poses];
    for (int i = 0; i < poses; i++) c[i] = l + (r - l) * (i + 0.5) / poses;
    for (int it = 0; it < 30; it++) {
      var sum = new double[poses]; var cnt = new double[poses];
      for (int x = l; x <= r; x++) {
        if (col[x] == 0) continue;
        int k = 0; double bd = double.MaxValue;
        for (int i = 0; i < poses; i++) { double d = Math.Abs(x - c[i]); if (d < bd) { bd = d; k = i; } }
        sum[k] += x * col[x]; cnt[k] += col[x];
      }
      for (int i = 0; i < poses; i++) if (cnt[i] > 0) c[i] = sum[i] / cnt[i];
    }
    // 2) Cortes no vale (menos pixels) entre centros vizinhos.
    var cuts = new int[poses - 1];
    for (int i = 0; i < poses - 1; i++) {
      int a = (int)(c[i] + (c[i + 1] - c[i]) * 0.2), b = (int)(c[i + 1] - (c[i + 1] - c[i]) * 0.2);
      double best = double.MaxValue; int bx = (a + b) / 2;
      for (int x = a; x <= b; x++) {
        double v = col[x] + Math.Abs(x - (a + b) / 2.0) * 0.01; // empate: prefere o meio
        if (v < best) { best = v; bx = x; }
      }
      cuts[i] = bx;
    }
    Func<int, int> seg = (x) => { int s = 0; while (s < poses - 1 && x > cuts[s]) s++; return s; };

    // 3) Componentes conectados (8 vizinhos).
    var label = new int[w * h];
    var stack = new int[w * h];
    var owner = new List<int>(); owner.Add(-1);
    var compPixelsPerSeg = new List<int[]>(); compPixelsPerSeg.Add(null);
    int n = 0;
    for (int y0 = 0; y0 < h; y0++) for (int x0 = 0; x0 < w; x0++) {
      if (!on(x0, y0) || label[y0 * w + x0] != 0) continue;
      n++;
      var per = new int[poses];
      int sp = 0; stack[sp++] = y0 * w + x0; label[y0 * w + x0] = n;
      while (sp > 0) {
        int p = stack[--sp]; int x = p % w, y = p / w;
        per[seg(x)]++;
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
          int nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          int q = ny * w + nx;
          if (label[q] == 0 && on(nx, ny)) { label[q] = n; stack[sp++] = q; }
        }
      }
      // Dono: segmento com mais pixels. Se o componente for dividido de verdade (2+ segmentos com >15%), divide por pixel (-2).
      int total = 0, k = 0; for (int i = 0; i < poses; i++) { total += per[i]; if (per[i] > per[k]) k = i; }
      int big = 0; for (int i = 0; i < poses; i++) if (per[i] > total * 0.15) big++;
      owner.Add(total < 40 ? -1 : (big > 1 ? -2 : k));
      compPixelsPerSeg.Add(per);
    }
    Func<int, int, int> poseOf = (x, y) => {
      int lb = label[y * w + x]; if (lb == 0) return -1;
      int o = owner[lb]; return o == -2 ? seg(x) : o;
    };

    // 4) Caixa de cada pose; altura comum para manter a mesma escala entre poses.
    var bx0 = new int[poses]; var bx1 = new int[poses]; int top = h, bottom = 0;
    for (int i = 0; i < poses; i++) { bx0[i] = w; bx1[i] = -1; }
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
      int s = poseOf(x, y); if (s < 0) continue;
      if (x < bx0[s]) bx0[s] = x; if (x > bx1[s]) bx1[s] = x;
      if (y < top) top = y; if (y > bottom) bottom = y;
    }
    int ch = bottom - top + 1;
    for (int s = 0; s < poses; s++) {
      if (bx1[s] < bx0[s]) return -1;
      int cw = bx1[s] - bx0[s] + 1;
      using (var crop = new Bitmap(cw, ch, PixelFormat.Format32bppArgb)) {
        var cd = crop.LockBits(new Rectangle(0, 0, cw, ch), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
        var outPx = new byte[cd.Stride * ch];
        for (int y = 0; y < ch; y++) for (int x = 0; x < cw; x++) {
          int sx = x + bx0[s], sy = y + top;
          int si = sy * stride + sx * 4, di = y * cd.Stride + x * 4;
          // Mantem pixels da pose e a borda suave (alpha baixo) que nao pertence a outra pose.
          int pose = poseOf(sx, sy);
          bool keep = pose == s || (pose == -1 && px[si + 3] <= 24 && seg(sx) == s);
          if (!keep) continue;
          outPx[di] = px[si]; outPx[di + 1] = px[si + 1]; outPx[di + 2] = px[si + 2]; outPx[di + 3] = px[si + 3];
        }
        Marshal.Copy(outPx, 0, cd.Scan0, outPx.Length);
        crop.UnlockBits(cd);
        int pad = 6;
        int ow = Math.Max(1, (int)Math.Round(cw * (double)(outH - 2 * pad) / ch)) + 2 * pad;
        using (var dst = new Bitmap(ow, outH, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(dst)) {
          g.Clear(Color.Transparent);
          g.InterpolationMode = InterpolationMode.HighQualityBicubic;
          g.PixelOffsetMode = PixelOffsetMode.HighQuality;
          g.CompositingQuality = CompositingQuality.HighQuality;
          using (var ia = new ImageAttributes()) {
            ia.SetWrapMode(WrapMode.TileFlipXY);
            g.DrawImage(crop, new Rectangle(pad, pad, ow - 2 * pad, outH - 2 * pad), 0, 0, cw, ch, GraphicsUnit.Pixel, ia);
          }
          dst.Save(paths[s], ImageFormat.Png);
        }
      }
    }
    return n;
  }
}
'@

function Get-Slug([string]$s) {
  $n = $s.Normalize([Text.NormalizationForm]::FormD)
  $sb = New-Object Text.StringBuilder
  foreach ($ch in $n.ToCharArray()) {
    if ([Globalization.CharUnicodeInfo]::GetUnicodeCategory($ch) -ne 'NonSpacingMark') { [void]$sb.Append($ch) }
  }
  ($sb.ToString().ToLowerInvariant() -replace '[^a-z0-9]+', '-').Trim('-')
}

New-Item -ItemType Directory -Force $Dest | Out-Null
$list = @()
foreach ($f in Get-ChildItem $Source -Filter *.png | Sort-Object Name) {
  $base = [IO.Path]::GetFileNameWithoutExtension($f.Name)
  $parts = $base -split '\s+-\s+', 2
  $name = $parts[0].Trim()
  $role = if ($parts.Count -gt 1) { $parts[1].Trim() } else { '' }
  $id = Get-Slug $base
  $dir = Join-Path $Dest $id
  New-Item -ItemType Directory -Force $dir | Out-Null
  $bmp = New-Object Drawing.Bitmap $f.FullName
  try {
    $paths = [string[]](0..3 | ForEach-Object { Join-Path $dir "pose$_.png" })
    [int]$found = [PoseSplitter]::SplitAndSave([System.Drawing.Bitmap]$bmp, [int]4, [int]$Height, $paths)
    if ($found -lt 0) { throw "Nao consegui separar as poses de $($f.Name)" }
  } finally { $bmp.Dispose() }
  $list += [ordered]@{ id = $id; name = $name; role = $role }
  Write-Host "ok  $id"
}
$json = ConvertTo-Json @($list) -Depth 3
[IO.File]::WriteAllText((Join-Path $Dest 'characters.json'), $json, (New-Object Text.UTF8Encoding($false)))
Write-Host "$($list.Count) personagens gerados em $Dest"
