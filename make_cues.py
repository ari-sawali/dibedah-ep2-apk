# make_cues.py -> src/cues.json  (SATU-SATUNYA sumber timing: komposisi + audio)
import json

FPS = 30
GAP = 0.25
LEAD = 0.10

# durasi VO final (trim silence, tempo natural TANPA atempo), diukur dari vo/f*.wav
VO_DUR = [6.403, 7.362, 30.867, 14.739, 5.200]
VO_TXT = [
    "Lo download aplikasi, ukurannya 200 MB. Isinya apa aja sih sampe segede itu?",
    "File APK itu sebenernya cuma file ZIP yang diganti namanya. Ganti .apk jadi .zip, isinya langsung keliatan.",
    "Satu, AndroidManifest. Ini KTP-nya aplikasi, isinya nama, ikon, sama daftar izin: boleh akses kamera, lokasi, kontak. Dua, classes.dex. Ini otaknya, semua kode programnya, cuma udah dikompilasi jadi bahasa mesin. Tiga, folder res sama assets. Layout tampilan, gambar, suara, semua di sini. Empat, tanda tangan digital. Bukti aplikasi ini beneran dari developer aslinya, bukan hasil utak-atik orang.",
    "Jadi intinya, ukuran aplikasi gede itu biasanya bukan dari kodenya, tapi dari gambar, video, dan library di dalemnya. Dan izin di manifest itu yang paling penting dicek, karena di situlah aplikasi minta akses ke data lo.",
    "Follow seri DIBEDAH. Episode berikutnya, gimana hacker nebak password lo.",
]

vo = []
t = LEAD
for i, d in enumerate(VO_DUR):
    vo.append(dict(file=f"f{i+1}.wav", start=round(t, 3), dur=d))
    t += d + GAP
VO_END = t - GAP
DUR = round(VO_END + 0.35, 2)  # 66.02

# batas adegan = awal segmen VO (adegan 1 mulai 0)
bounds = [round(v["start"], 2) for v in vo[1:]]  # [6.75, 14.37, 45.48, 60.47]

# langkah di adegan 3 = AWAL tiap bagian (proporsional jumlah kata narasi s3: 56 kata)
s3 = vo[2]["start"]
part_frac = [0, 16 / 56, 29 / 56, 41 / 56]  # manifest, dex, res/assets, tanda tangan
steps = [round(s3 + f * VO_DUR[2], 2) for f in part_frac]  # [14.37, 23.18, 30.35, 36.97]

ev = dict(
    drop_land=0.80,           # ikon aplikasi mendarat di layar HP (adegan 1)
    count0=0.55,              # angka ukuran mulai count-up
    mb_slam=2.05,             # angka berhenti di 200 MB + slam
    qmark=4.35,               # tanda tanya bermunculan
    logo_in=bounds[3] + 0.25,
    final=DUR - 0.75,
)
ev["rename"] = round(vo[1]["start"] + 4.20, 2)   # "Ganti .apk jadi .zip"
ev["burst"] = round(vo[1]["start"] + 5.95, 2)    # zip kebuka, file keluar
ev["stamp"] = round(steps[3] + 1.30, 2)          # stempel tanda tangan menghantam
ev["bar_in"] = round(bounds[2] + 0.35, 2)        # diagram ukuran mulai (adegan 4)
ev["perm_in"] = round(bounds[2] + 7.37, 2)       # daftar izin muncul
ev["circle"] = round(bounds[2] + 10.90, 2)       # izin aneh dilingkari merah

sfx = []
sfx += [dict(t=0.0, type="impact", gain=0.85)]
sfx += [dict(t=ev["drop_land"], type="thud", gain=0.9)]
sfx += [dict(t=ev["count0"], type="ticks", d=ev["mb_slam"] - ev["count0"], step=0.07, gain=0.45)]
sfx += [dict(t=ev["mb_slam"], type="thud", gain=0.85), dict(t=ev["mb_slam"], type="bell", f=392, gain=0.45)]
sfx += [dict(t=ev["qmark"] + i * 0.22, type="pop", gain=0.6) for i in range(3)]
sfx += [dict(t=b - 0.30, type="whoosh", d=0.5, gain=0.8) for b in bounds]
sfx += [dict(t=b, type="thud", gain=0.4) for b in bounds]
sfx += [dict(t=ev["rename"], type="glitch", d=0.45, gain=0.8)]
sfx += [dict(t=ev["burst"] + i * 0.09, type="pop", gain=0.55) for i in range(8)]
sfx += [dict(t=ev["burst"] + 0.75, type="plink", gain=0.5)]
for st in steps[1:]:
    sfx += [dict(t=st, type="pop", gain=0.7)]
sfx += [dict(t=steps[1] + 0.5, type="ticks", d=2.4, step=0.09, gain=0.35)]  # aliran bytecode
sfx += [dict(t=ev["stamp"] - 0.85, type="riser", d=0.85, gain=0.7)]
sfx += [dict(t=ev["stamp"], type="impact", gain=0.95), dict(t=ev["stamp"], type="bell", f=523, gain=0.5),
        dict(t=ev["stamp"], type="clap", gain=0.7)]
sfx += [dict(t=ev["bar_in"], type="ticks", d=1.8, step=0.08, gain=0.4)]
sfx += [dict(t=ev["perm_in"] + i * 0.38, type="pop", gain=0.55) for i in range(4)]
sfx += [dict(t=ev["circle"], type="thud", gain=0.8), dict(t=ev["circle"], type="bell", f=196, gain=0.55)]
sfx += [dict(t=ev["logo_in"], type="sparkle", gain=0.7)]
sfx += [dict(t=ev["final"], type="sparkle", gain=0.6)]

music = dict(
    bpm=100,
    bars=["Am", "F", "Dm", "E"] * 9,
    breaks=[[bounds[2], bounds[2] + 1.8]],
    build=[ev["stamp"] - 2.4, ev["stamp"] - 0.85],
    final=ev["final"], arp_from=2.0, hat_from=1.2, clap_from=4.8,
    final_chord="Am",
)

# caption: frasa per segmen, timing proporsional jumlah kata
PHRASES = [
    ["Lo download aplikasi,", "ukurannya 200 MB.", "Isinya apa aja sih", "sampe segede itu?"],
    ["File APK itu sebenernya", "cuma file ZIP yang diganti namanya.", "Ganti .apk jadi .zip,", "isinya langsung keliatan."],
    ["Satu, AndroidManifest.", "Ini KTP-nya aplikasi, isinya nama, ikon,", "sama daftar izin: boleh akses kamera, lokasi, kontak.",
     "Dua, classes.dex.", "Ini otaknya, semua kode programnya,", "cuma udah dikompilasi jadi bahasa mesin.",
     "Tiga, folder res sama assets.", "Layout tampilan, gambar, suara, semua di sini.",
     "Empat, tanda tangan digital.", "Bukti aplikasi ini beneran dari developer aslinya,", "bukan hasil utak-atik orang."],
    ["Jadi intinya, ukuran aplikasi gede itu", "biasanya bukan dari kodenya,", "tapi dari gambar, video,", "dan library di dalemnya.",
     "Dan izin di manifest itu", "yang paling penting dicek,", "karena di situlah aplikasi", "minta akses ke data lo."],
    ["Follow seri DIBEDAH.", "Episode berikutnya,", "gimana hacker nebak password lo."],
]
captions = []
for v, phs in zip(vo, PHRASES):
    total_words = sum(len(p.split()) for p in phs)
    ct = v["start"]
    for p in phs:
        d = v["dur"] * len(p.split()) / total_words
        captions.append(dict(start=round(ct, 2), end=round(ct + d, 2), text=p))
        ct += d

out = dict(fps=FPS, dur=DUR, vo=vo, bounds=bounds, steps=steps, ev=ev,
           sfx=sfx, music=music, captions=captions)
json.dump(out, open("src/cues.json", "w"), indent=1)
print("cues ok: dur", DUR, "| bounds", bounds, "| steps", steps, "| captions", len(captions))
