# Kalite Klasörü — içerik yazım kılavuzu

Tek kaynak: her klasör için bir JSON dosyası → `icerik/<KLASÖR>.json` (UTF-8). Aynı veriden (1) tek dosyalık HTML takip uygulaması, (2) Word form klasörü üretilir. Okur: hastane kalite birimi ve o birimde formu eline alan çalışan (hemşire, temizlik görevlisi, tekniker, sekreter). Dil: sade, doğru Türkçe; kısa emir/durum cümleleri.

```json
{"klasor":"EN",
 "dokumanlar":[ {…}, … ],
 "sks":{"SEN01":"Enfeksiyon kontrol komitesi", …},
 "kaynaklar":[{"ad":"Yataklı Tedavi Kurumları Enfeksiyon Kontrol Yönetmeliği (RG 18.12.2025/33111)","url":"…","not":"md. 7: toplantı sıklığı"}]}
```

## Doküman alanları
| alan | zorunlu | açıklama |
|---|---|---|
| kod | ✔ | `<bölüm kodu>.<tür>.<NN>`; ör. `EN.FR.05`. Tür: FR form, TL talimat, PR prosedür, PL plan, LS liste, RH rehber, RB rıza belgesi, YD yardımcı doküman (tutanak). Her türün numarası 01'den başlar (sana başka aralık verilmedikçe). |
| ad | ✔ | "… Formu", "… Talimatı" gibi biten açık ad, ≤ 75 karakter |
| birim | ✔ | kullanılacağı birimler: `veri/birimler.json` kimlikleri ya da grup: `*` (tümü), `@hasta` (hasta bakılan tüm birimler), `@yatak` (yataklı), `@lab`, `@destek`, `@idari` |
| doldur | ✔ | formun doldurulma sıklığı: `islem` (her işlem/hasta), `vardiya`, `gunluk`, `haftalik`, `15gun`, `aylik`, `3aylik`, `6aylik`, `yillik`, `olay` (gerektiğinde) |
| takip | ✔ | kalite biriminin bu formu hangi dönemde isteyeceği: `aylik`, `3aylik`, `6aylik`, `yillik`, `yok`. Günlük/vardiyalık çizelge → genelde `aylik` (ay sonunda çizelge teslim alınır). Hasta dosyasında kalan form ve olaya bağlı form → `yok`. Talimat/prosedür/plan/liste/rehber → `yillik` (gözden geçirme). |
| oncelik | ✔ | 1 = temel (çekirdek standart ya da mevzuat gereği; küçük bir ilçe hastanesinde de tutulur), 2 = ek/ayrıntı |
| sorumlu | ✔ | dolduran görev unvanı ("Temizlik görevlisi / birim sorumlu hemşiresi") |
| amac | ✔ | tek cümle: bu kayıt neyi güvenceye alır |
| dayanak | ✔ | SKS standart kodları dizisi, ör. `["SEN10"]` (yalnız `kaynak/bolum/*.txt` içinde gördüğün kodlar) |
| mevzuat | – | yalnız yerel kaynak dosyasında okuduğun ya da resmî sitede doğruladığın mevzuat; kısa ad + madde |
| yon | – | `yatay` ya da (varsayılan) `dikey` |
| hasta | – | `true`: kişiye/hastaya özel form (ad soyad içerir). Uygulamada kayıt tutulmaz, yalnız basılır. |
| bolumler | ✔ | aşağıdaki parçalar, sırayla |

## Bölüm parçaları (`tip`)
1. `alan` — üst bilgi/serbest alanlar: `{"tip":"alan","baslik":"Genel bilgiler","alanlar":["Tarih|tarih","Birim|birim","Vardiya|secim:Gündüz;Akşam;Gece","Bulunan sorunlar|uzun"]}`
   Alan türü: (boş)=kısa metin, `uzun`, `sayi`, `tarih`, `saat`, `birim`, `secim:a;b;c` (tek), `coklu:a;b;c` (birden çok), `onay` (tek kutu).
2. `kontrol` — denetim/kontrol listesi, puanı otomatik hesaplanır: `{"tip":"kontrol","baslik":"…","olcek":"uygun","maddeler":["El antiseptiği her yatak başında var ve dolu", …]}`
   `olcek`: `uygun` (Uygun/Uygun değil/Kapsam dışı), `evet` (Evet/Hayır/Kapsam dışı), `yapildi` (Yapıldı/Yapılmadı/Gerekmedi), `anket5` (Kesinlikle katılıyorum … Kesinlikle katılmıyorum), `var` (Var/Yok/Kapsam dışı).
   Her madde tek şeyi sorar, gözle doğrulanabilir, OLUMLU yazılır ("uygun"=iyi durum). "ve" ile iki ayrı şeyi sorma.
3. `cizelge` — boş satırlı kayıt tablosu: `{"tip":"cizelge","baslik":"…","sutunlar":["Tarih|tarih","Saat|saat","Yapılan işlem","Uygun mu|secim:Evet;Hayır","Paraf"],"satir":15}`. Dikeyde ≤ 8, yatayda ≤ 12 sütun. Satırları belliyse `"satirlar":["Buzdolabı 1","Buzdolabı 2"]` (ilk sütunu doldurur, `satir` yazma).
4. `gunluk` — aylık ya da haftalık işaretleme çizelgesi: `{"tip":"gunluk","baslik":"…","donem":"ay","maddeler":["Zemin paspaslandı (sabah)", …],"alt":["Yapan (paraf)","Kontrol eden (paraf)"]}`. `donem`: `ay` (31 sütun, form yatay olur, ≤ 24 madde) ya da `hafta` (7 sütun). Ölçüm yazılacaksa `"deger":true` (hücre geniş sayı alanı; ≤ 6 satır).
5. `olcek` — puanlı ölçek: `{"tip":"olcek","baslik":"…","maddeler":[{"soru":"Göz açma","secenek":[["Spontan",4],["Sesle",3]]}],"yorum":[[3,8,"Ağır"],[9,12,"Orta"]]}`. Yalnız yaygın kullanılan ve puanlarından emin olduğun ölçekler; emin değilsen ölçeği koyma, "Kullanılan ölçek ve toplam puan" alanı koy.
6. `tablo` — sabit bilgi tablosu: `{"tip":"tablo","baslik":"…","sutunlar":["Alan","Sıklık"],"satirlar":[["…","…"]]}`
7. `metin` — `{"tip":"metin","baslik":"Amaç","paragraf":["…"],"maddeler":["…"],"sirali":true}` (talimat/prosedür ve form altı kısa açıklama için).
8. `imza` — `{"tip":"imza","kisiler":["Denetleyen","Birim sorumlusu"]}` (form kullanımda imzalanacaksa; hazırlayan/kontrol/onay bloğunu YAZMA, o otomatik eklenir).

Üst başlık (kurum, ad, kod, yayın/revizyon tarihi, revizyon no, sayfa) ve "Hazırlayan–Kontrol eden–Onaylayan" otomatik basılır; içeriğe koyma.

## İçerik kuralları
- **Gerçek, sahada kullanılabilir form yaz.** Madde sayısı konuya göre: birim denetimi 15–30 madde (2–4 başlığa bölünmüş), basit çizelge 6–12 sütun/madde. Genel laf ("temizlik yeterli mi") yerine gözlenebilir durum ("Lavabo çevresinde kireç ve leke yok").
- Her birimin formu o birime özgü olsun; aynı formu ad değiştirip çoğaltma. Başka klasörde olacağını bildiğin genel formu (DÖF, toplantı tutanağı, eğitim katılım) yeniden yazma, atıf yap.
- **Uydurma yok.** Sayısal sınır (sıcaklık, süre, ppm, oran) yalnız: yerel kaynak dosyasında varsa, resmî/ulusal rehberde doğruladıysan ya da tartışmasız yerleşik bilgiyse (ör. ilaç buzdolabı 2–8 °C). Ürüne/kuruma göre değişiyorsa "üretici talimatına göre" ya da "Enfeksiyon Kontrol Komitesi kararına göre: ……" diye boş bırak. Mevzuat adı/maddesini doğrulamadan yazma; emin değilsen `mevzuat` alanını boş geç.
- **SKS ve diğer rehber metinlerini kelimesi kelimesine kopyalama** (telif uyarısı var): gereği anla, kendi cümlenle kontrol maddesine çevir. Doğrulayıcı 12+ kelimelik birebir eşleşmeyi reddeder.
- Gerçek kişi, hastane, firma, ürün markası adı yok.
- Hasta kimliği gerektirmeyen formda hasta adı isteme; gerekiyorsa "Protokol no" kullan ya da `hasta:true`.
- Talimat/prosedür yapısı: Amaç, Kapsam, (gerekirse Tanımlar/Kısaltmalar), Sorumlular, Faaliyet akışı (sıralı), İlgili dokümanlar. 250–600 kelime, adım adım.
- `sks`: klasörüne düşen her SKS standardı için KENDİ cümlenle 3–9 kelimelik kısa başlık (≤ 80 karakter, sonunda nokta yok).
- `kaynaklar`: gerçekten açıp okuduğun kaynaklar.

## Kaynaklar (önce bunlar)
`KAYNAK` klasörü (görev metninde yolu var): `bolum/<KOD>.txt` SKS 6.1 bölüm bölüm (kod, puan, ölçütler) · `sks61.txt` kitabın tamamı (ekler: Ek-1 düşme ölçekleri, Ek-2 figürler, Ek-3 hata sınıflandırma, Ek-4 güvenli cerrahi, Ek-5 güvenli doğum) · `gosterge30.txt` Gösterge Rehberi 3.0 · `enf2025.txt` yeni Enfeksiyon Kontrol Yönetmeliği (18.12.2025) · `acil-teblig.txt`+`acil-2024.txt` · `atik.txt`+`atik2022.txt` Tıbbi Atık Yönetmeliği ve değişikliği · `risk-rehberi.txt` · `shie-tani.txt` · `isg-rehberi.txt` · `temizlik-ogu.txt` (bir üniversite hastanesinin temizlik rehberi; resmî değil, örnek) · `rg20261027-4.txt` elektronik rıza yönetmeliği. Büyük dosyaları tümüyle okuma; Grep ile ilgili yeri bul.
