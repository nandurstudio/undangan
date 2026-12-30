"""
Template & helper pengiriman email Survey Kepuasan KN GREAT 2026.
Mendukung Light Mode & Dark Mode (meta color-scheme, prefers-color-scheme, Outlook [data-ogsb]/[data-ogsc]),
inline CID PNG QR (`cid:survey-qr`), CTA solid Outlook-safe, dan link ter-highlight.
"""

from email.message import EmailMessage
from email.utils import formatdate, make_msgid


def build_kngreat_survey_html(
    *,
    name: str,
    department: str,
    survey_url: str,
    qr_img_src: str = "cid:survey-qr",
) -> str:
    dept_label = department or "-"

    return f"""<!doctype html>
<html lang="id" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>Survey Kepuasan KN GREAT 2026 — {name}</title>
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
              <tr>
                <td align="center" bgcolor="#181c26" class="email-header-bg" style="padding:26px 24px 20px;border-bottom:1px solid #78602a;background-color:#181c26;">
                  <p style="margin:0 0 4px;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#c69a2f;font-weight:bold;">
                    Survey Kepuasan Pasca-Acara
                  </p>
                  <h1 class="email-text-gold" style="margin:0;font-size:28px;line-height:1.15;color:#edd58c;letter-spacing:1.5px;">
                    KN GREAT 2026
                  </h1>
                  <p style="margin:6px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#d9ceb8;font-weight:bold;">
                    KALBE NUTRITIONALS
                  </p>
                </td>
              </tr>
              <tr>
                <td class="email-text-main" style="padding:24px;font-size:14px;line-height:1.65;color:#f6ecd4;">
                  <p style="margin:0 0 10px;">Selamat Pagi &amp; Semangat Pagi,</p>
                  <p style="margin:0 0 14px;">
                    Yth. Bapak/Ibu <strong class="email-text-gold" style="color:#edd58c;">{name}</strong><br />
                    <span style="font-family:Arial,Helvetica,sans-serif;font-size:11.5px;color:#b8ad94;text-transform:uppercase;letter-spacing:0.8px;">
                      Departemen: {dept_label}
                    </span>
                  </p>
                  <p style="margin:0 0 16px;">
                    Terima kasih atas partisipasi dan antusiasme Bapak/Ibu dalam acara <strong>KN GREAT 2026</strong>.
                    Untuk membantu kami menghadirkan acara yang lebih baik lagi ke depannya, mohon kesediaan Bapak/Ibu meluangkan waktu 1–2 menit untuk mengisi <strong>Survey Kepuasan KN GREAT 2026</strong> melalui tautan personal di bawah ini:
                  </p>

                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 12px;">
                    <tbody>
                      <tr>
                        <td align="center">
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                            <tbody>
                              <tr>
                                <td align="center" bgcolor="#c69a2f" style="background-color:#c69a2f;border-radius:999px;">
                                  <a href="{survey_url}" target="_blank" rel="noopener noreferrer" class="email-cta-text" style="display:inline-block;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;font-weight:bold;text-transform:uppercase;letter-spacing:0.8px;color:#0d0f12;text-decoration:none;padding:13px 28px;">
                                    Isi Survey Kepuasan KN GREAT 2026
                                  </a>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <p style="margin:0 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#a89368;text-align:center;">
                    Tombol tidak merespons? <a href="{survey_url}" target="_blank" rel="noopener noreferrer" style="color:#edd58c;text-decoration:underline;">Klik di sini</a>, atau salin tautan berikut:
                  </p>
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#1b202b" class="email-panel-bg" style="margin:0 0 18px;background-color:#1b202b;border:1px solid #4e3f1d;border-radius:8px;">
                    <tbody>
                      <tr>
                        <td align="center" style="padding:8px 10px;font-family:Consolas,Monaco,monospace;font-size:11px;color:#edd58c;word-break:break-all;">
                          <a href="{survey_url}" target="_blank" rel="noopener noreferrer" style="color:#edd58c;text-decoration:underline;">{survey_url}</a>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#1a1d26" class="email-panel-bg" style="margin:0 0 18px;border:1px dashed #4b5563;border-radius:10px;background-color:#1a1d26;">
                    <tbody>
                      <tr>
                        <td align="center" style="padding:14px;">
                          <p style="margin:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:11.5px;font-weight:bold;text-transform:uppercase;letter-spacing:0.6px;color:#e5e7eb;">
                            Scan dari HP untuk Isi Survey
                          </p>
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0" bgcolor="#ffffff" class="email-qr-wrap" style="background-color:#ffffff;border-radius:8px;">
                            <tbody>
                              <tr>
                                <td style="padding:8px;">
                                  <img src="{qr_img_src}" alt="QR Survey KN GREAT 2026" width="120" height="120" style="display:block;width:120px;height:120px;border:0;" />
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <p style="margin:0;font-size:13px;color:#b8ad94;line-height:1.55;">
                    Atas perhatian dan masukannya, kami ucapkan terima kasih.<br />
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
</html>
"""


def build_kngreat_survey_email(
    *,
    to_email: str,
    name: str,
    department: str,
    survey_url: str,
    qr_png_bytes: bytes,
    from_email: str = "Admin KNGREAT 2026 <no-reply@kngreat.com>",
) -> EmailMessage:
    msg = EmailMessage()
    msg["Subject"] = f"Survey Kepuasan KN GREAT 2026 — {name}"
    msg["From"] = from_email
    msg["To"] = to_email
    msg["Date"] = formatdate(localtime=True)
    msg["Message-ID"] = make_msgid(domain="kngreat.com")

    plain = (
        f"Selamat Pagi & Semangat Pagi,\n\n"
        f"Yth. Bapak/Ibu {name} ({department or '-'}),\n\n"
        f"Mohon kesediaannya mengisi Survey Kepuasan KN GREAT 2026 melalui tautan berikut:\n"
        f"{survey_url}\n\n"
        f"Terima kasih.\n"
        f"Panitia KNGREAT 2026"
    )
    msg.set_content(plain)

    html = build_kngreat_survey_html(
        name=name,
        department=department,
        survey_url=survey_url,
        qr_img_src="cid:survey-qr",
    )
    msg.add_alternative(html, subtype="html")
    html_part = msg.get_payload()[1]
    html_part.add_related(
        qr_png_bytes,
        maintype="image",
        subtype="png",
        cid="survey-qr",
        filename="survey-qr.png",
    )
    return msg
