"""
Template & helper pengiriman email resmi KNGREAT 2026 (Admin KNGREAT 2026).
Mendukung Light Mode & Dark Mode (meta color-scheme, prefers-color-scheme, Outlook [data-ogsb]/[data-ogsc]),
inline CID PNG QR (`cid:invite-qr`), CTA solid Outlook-safe, dan link ter-highlight.
"""

from email.message import EmailMessage
from email.utils import formatdate, make_msgid


def build_kngreat_html(
    *,
    name: str,
    department: str,
    accommodation: str,
    invite_url: str,
    qr_img_src: str = "cid:invite-qr",
) -> str:
    dept_label = department or "-"
    acc_label = accommodation or "Menyesuaikan / Mandiri"

    return f"""<!doctype html>
<html lang="id" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>You're Invited: KNGREAT 2026 GRAMMY — {name}</title>
  <style>
    :root {{
      color-scheme: light dark;
      supported-color-schemes: light dark;
    }}
    @media (prefers-color-scheme: dark) {{
      .email-body-bg {{ background-color: #0b0d12 !important; }}
      .email-card-bg {{ background-color: #14171f !important; border-color: #c69a2f !important; }}
      .email-header-bg {{ background-color: #181c26 !important; }}
      .email-panel-bg {{ background-color: #1a1d26 !important; }}
      .email-link-box {{ background-color: #1b202b !important; }}
      .email-qr-wrap {{ background-color: #ffffff !important; }}
      .email-text-main {{ color: #f6ecd4 !important; }}
      .email-text-gold {{ color: #edd58c !important; }}
    }}
    [data-ogsb] .email-body-bg {{ background-color: #0b0d12 !important; }}
    [data-ogsb] .email-card-bg {{ background-color: #14171f !important; }}
    [data-ogsb] .email-header-bg {{ background-color: #181c26 !important; }}
    [data-ogsb] .email-panel-bg {{ background-color: #1a1d26 !important; }}
    [data-ogsb] .email-qr-wrap {{ background-color: #ffffff !important; }}
    [data-ogsc] .email-text-gold {{ color: #edd58c !important; }}
    [data-ogsc] .email-text-main {{ color: #f6ecd4 !important; }}
    [data-ogsc] .email-cta-text {{ color: #0d0f12 !important; }}
  </style>
</head>
<body class="email-body-bg" style="margin:0;padding:12px;background-color:#0d0f14;font-family:Georgia,'Times New Roman',serif;color:#f6ecd4;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#0d0f14" class="email-body-bg" style="background-color:#0d0f14;">
    <tbody>
      <tr>
        <td align="center" style="padding:12px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#14171f" class="email-card-bg" style="max-width:600px;background-color:#14171f;border:1px solid #c69a2f;border-radius:14px;overflow:hidden;">
            <tbody>
              <!-- Header -->
              <tr>
                <td align="center" bgcolor="#181c26" class="email-header-bg" style="padding:26px 24px 20px;border-bottom:1px solid #4e3f1d;background-color:#181c26;">
                  <p class="email-text-gold" style="margin:0 0 4px;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#c69a2f;font-weight:bold;white-space:nowrap;">Proudly Present</p>
                  <h1 class="email-text-gold" style="margin:0;font-size:30px;line-height:1.15;color:#edd58c;letter-spacing:1.5px;white-space:nowrap;">KNGREAT 2026</h1>
                  <p style="margin:5px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#d9ceb8;font-weight:bold;white-space:nowrap;">KALBE NUTRITIONALS</p>
                  <p class="email-text-gold" style="margin:8px 0 0;font-style:italic;font-size:16px;color:#edd58c;letter-spacing:4px;">GRAMMY</p>
                </td>
              </tr>

              <!-- Body -->
              <tr>
                <td class="email-text-main" style="padding:24px 24px;font-size:14px;line-height:1.6;color:#f6ecd4;">
                  <p style="margin:0 0 8px;">Selamat Pagi &amp; Semangat Pagi,</p>
                  <p style="margin:0 0 14px;">
                    Yth. Bapak/Ibu <strong class="email-text-gold" style="color:#edd58c;">{name}</strong><br />
                    <span style="font-family:Arial,Helvetica,sans-serif;font-size:11.5px;color:#b8ad94;text-transform:uppercase;letter-spacing:0.8px;">Departemen: {dept_label}</span>
                  </p>
                  <p style="margin:0 0 16px;">
                    Dengan penuh hormat, kami mengundang Bapak/Ibu untuk hadir pada acara puncak penghargaan <strong>KNGREAT 2026 &mdash; GRAMMY</strong>:
                  </p>

                  <!-- Detail Acara -->
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#1a1d26" class="email-panel-bg" style="margin:0 0 20px;background-color:#1a1d26;border:1px solid #6e5822;border-radius:10px;">
                    <tbody>
                      <tr>
                        <td style="padding:11px 10px 7px 14px;color:#c69a2f;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;font-weight:bold;white-space:nowrap;width:115px;vertical-align:top;">Hari/Tanggal</td>
                        <td style="padding:11px 14px 7px 6px;color:#ffffff;font-size:14px;line-height:1.4;">Senin, 14 Desember 2026</td>
                      </tr>
                      <tr>
                        <td style="padding:7px 10px 7px 14px;color:#c69a2f;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;font-weight:bold;white-space:nowrap;vertical-align:top;">Pukul</td>
                        <td style="padding:7px 14px 7px 6px;color:#ffffff;font-size:14px;line-height:1.4;">08.00 WIB - Selesai</td>
                      </tr>
                      <tr>
                        <td style="padding:7px 10px 7px 14px;color:#c69a2f;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;font-weight:bold;white-space:nowrap;vertical-align:top;">Lokasi</td>
                        <td style="padding:7px 14px 7px 6px;color:#ffffff;font-size:14px;line-height:1.4;">Mercure Hotel Karawang</td>
                      </tr>
                      <tr>
                        <td style="padding:7px 10px 7px 14px;color:#c69a2f;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;font-weight:bold;white-space:nowrap;vertical-align:top;">Dresscode</td>
                        <td style="padding:7px 14px 7px 6px;color:#ffffff;font-size:14px;line-height:1.4;">Formal Attire</td>
                      </tr>
                      <tr>
                        <td style="padding:7px 10px 11px 14px;color:#c69a2f;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;font-weight:bold;white-space:nowrap;vertical-align:top;">Akomodasi</td>
                        <td class="email-text-gold" style="padding:7px 14px 11px 6px;color:#edd58c;font-size:14px;font-weight:bold;line-height:1.4;">{acc_label}</td>
                      </tr>
                    </tbody>
                  </table>

                  <!-- QR Khusus Buka dari Komputer ke HP (Ditempatkan di atas tombol CTA agar langsung terlihat) -->
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#171a22" class="email-panel-bg" style="margin:0 0 18px;background-color:#171a22;border:1px dashed #c69a2f;border-radius:10px;">
                    <tbody>
                      <tr>
                        <td align="center" style="padding:16px 14px;">
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 8px;">
                            <tbody>
                              <tr>
                                <td bgcolor="#852321" style="background-color:#852321;padding:3px 10px;border-radius:999px;font-family:Arial,Helvetica,sans-serif;font-size:10px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:#fecaca;">Bukan Tiket Masuk &bull; Scan Dari Email Ini</td>
                              </tr>
                            </tbody>
                          </table>
                          <p style="margin:0 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:0.6px;color:#edd58c;" class="email-text-gold">Buka Email di PC/Laptop? Scan QR Ini Pakai Kamera HP</p>
                          <p style="margin:0 0 12px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#cbd5e1;">
                            Arahkan kamera HP Anda ke QR di bawah ini untuk membuka undangan di HP.<br />
                            <span style="color:#9ca3af;">(<strong>QR Tiket Masuk &amp; E-Voucher</strong> di dalam web undangan <strong>tidak perlu di-scan sendiri</strong> &mdash; cukup ditunjukkan ke Panitia saat acara.)</span>
                          </p>
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0" bgcolor="#ffffff" class="email-qr-wrap" style="background-color:#ffffff;border:1px solid #6b7280;border-radius:8px;">
                            <tbody>
                              <tr>
                                <td bgcolor="#ffffff" class="email-qr-wrap" style="padding:8px;background-color:#ffffff;">
                                  <img src="{qr_img_src}" alt="Scan dengan kamera HP untuk membuka undangan" width="140" height="140" style="display:block;width:140px;height:140px;border:0;background-color:#ffffff;" />
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <p style="margin:0 0 10px;font-family:Arial,Helvetica,sans-serif;font-size:11.5px;color:#b8ad94;text-align:center;">
                    Atau jika membuka email langsung dari HP, tekan tombol di bawah ini:
                  </p>

                  <!-- Outlook-safe Solid CTA Button -->
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 10px;">
                    <tbody>
                      <tr>
                        <td align="center">
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                            <tbody>
                              <tr>
                                <td align="center" bgcolor="#c69a2f" style="background-color:#c69a2f;border-radius:999px;">
                                  <a href="{invite_url}" target="_blank" rel="noopener noreferrer" class="email-cta-text" style="display:inline-block;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;font-weight:bold;text-transform:uppercase;letter-spacing:0.8px;color:#0d0f12;background-color:#c69a2f;text-decoration:none;padding:13px 26px;border-radius:999px;white-space:nowrap;">Buka Undangan &amp; Isi Kehadiran</a>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <p style="margin:0 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#a89368;text-align:center;">
                    Tombol tidak merespons? <a href="{invite_url}" target="_blank" rel="noopener noreferrer" class="email-text-gold" style="color:#edd58c;text-decoration:underline;font-weight:bold;">Klik di sini</a>, atau salin tautan berikut ke browser Anda:
                  </p>

                  <!-- Highlighted Direct Link Box -->
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#1b202b" class="email-link-box" style="margin:0 0 20px;background-color:#1b202b;border:1.5px solid #c69a2f;border-radius:8px;">
                    <tbody>
                      <tr>
                        <td align="center" style="padding:10px 12px;font-family:Consolas,Monaco,monospace;font-size:12px;color:#ffd978;word-break:break-all;">
                          <a href="{invite_url}" target="_blank" rel="noopener noreferrer" style="color:#ffd978;font-weight:bold;text-decoration:underline;">{invite_url}</a>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <!-- 3 Langkah Mudah -->
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#1d1b16" class="email-panel-bg" style="margin:0 0 18px;background-color:#1d1b16;border-left:3px solid #c69a2f;">
                    <tbody>
                      <tr>
                        <td style="padding:12px 14px;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#e5dcc5;line-height:1.6;">
                          <p class="email-text-gold" style="margin:0 0 6px;color:#edd58c;font-weight:bold;font-size:12.5px;">3 Langkah Mudah Sebelum Hadir:</p>
                          <p style="margin:0 0 4px;">1. <strong>Buka undangan</strong> melalui HP Anda (scan QR email di atas atau klik tombol emas).</p>
                          <p style="margin:0 0 4px;">2. <strong>Isi Konfirmasi Kehadiran (RSVP)</strong> di dalam undangan.</p>
                          <p style="margin:0;">3. <strong>Tunjukkan QR Tiket &amp; E-Voucher</strong> di web undangan ke <strong>Panitia</strong> saat acara (tidak perlu di-scan sendiri).</p>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <!-- Signature -->
                  <p style="margin:0;font-size:13px;color:#b8ad94;line-height:1.55;">
                    Terima kasih atas perhatian dan kehadirannya.<br />
                    Regards,<br />
                    <strong class="email-text-gold" style="color:#edd58c;">Panitia KNGREAT 2026</strong><br />
                    <span style="font-size:11.5px;letter-spacing:0.3px;">PT. SANGHIANG PERKASA &bull; KALBE NUTRITIONALS</span>
                  </p>
                </td>
              </tr>
            </tbody>
          </table>
        </td>
      </tr>
    </tbody>
  </table>
</body>
</html>"""


def build_kngreat_email(
    *,
    to_email: str,
    name: str,
    department: str,
    accommodation: str,
    invite_url: str,
    qr_png_bytes: bytes,
) -> EmailMessage:
    dept_label = department or "-"
    acc_label = accommodation or "Menyesuaikan / Mandiri"

    msg = EmailMessage()
    msg["From"] = "Admin KNGREAT 2026 <no-reply@kalbenutritionals.com>"
    msg["To"] = to_email
    msg["Subject"] = f"You're Invited: KNGREAT 2026 GRAMMY — {name} ({dept_label})"
    msg["Date"] = formatdate(localtime=True)
    msg["Message-ID"] = make_msgid(domain="kalbenutritionals.com")
    msg["Importance"] = "high"
    msg["X-Priority"] = "1"

    text = "\n".join([
        "PROUDLY PRESENT — KNGREAT 2026 KALBE NUTRITIONALS (GRAMMY)",
        "",
        "Selamat Pagi & Semangat Pagi,",
        f"Yth. Bapak/Ibu {name}",
        f"DEPARTEMEN: {dept_label}",
        "",
        "Dengan penuh hormat, kami mengundang Bapak/Ibu untuk hadir pada acara puncak penghargaan KNGREAT 2026 — GRAMMY:",
        "- Hari/Tanggal : Senin, 14 Desember 2026",
        "- Pukul        : 08.00 WIB - Selesai",
        "- Lokasi       : Mercure Hotel Karawang",
        "- Dresscode    : Formal Attire",
        f"- Akomodasi    : {acc_label}",
        "",
        "Buka Undangan & Isi Kehadiran:",
        invite_url,
        "",
        "3 Langkah Mudah Sebelum Hadir:",
        "1. Buka undangan melalui HP Anda (klik tombol emas / link di atas).",
        "2. Isi Konfirmasi Kehadiran (RSVP) di dalam undangan.",
        "3. Simpan & tunjukkan QR Tiket dari HP Anda saat registrasi di lokasi.",
        "",
        "Terima kasih atas perhatian dan kehadirannya.",
        "Regards,",
        "Panitia KNGREAT 2026 — PT. SANGHIANG PERKASA • KALBE NUTRITIONALS",
    ])

    html = build_kngreat_html(
        name=name,
        department=department,
        accommodation=accommodation,
        invite_url=invite_url,
        qr_img_src="cid:invite-qr",
    )

    msg.set_content(text)
    msg.add_alternative(html, subtype="html")
    html_part = msg.get_payload()[1]
    html_part.add_related(
        qr_png_bytes,
        maintype="image",
        subtype="png",
        cid="invite-qr",
        filename="invite-qr.png",
        disposition="inline",
    )
    return msg
