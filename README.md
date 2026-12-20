# Kalite Klasörü

Hastaneler için örnek kalite klasörü ve formların takibini yapan tek dosyalık uygulama. 52 klasörde 1.039 belge var; bunların 778'i form. Kalanı prosedür, talimat, plan, liste, rehber ve rıza belgesidir.

> **Örnektir.** Hastane yönetimi onaylamadan yürürlüğe girmez. Üstünde "TASLAK" yazan belgeler tıbbi ya da hukuki içeriklidir; adı yazan kişi ya da kurul onaylamadan kullanılmamalıdır. "……" ile boş bırakılan sınır değerleri ürün belgesine ve komite kararına göre doldurulur.

## Kullanım

`Kalite Klasörü Takip.html` dosyasını indirip Edge ya da Chrome ile açın. Kurulum ve internet gerekmez.

- **Takip çizelgesi:** hangi form, hangi birimden, hangi dönemde geldi; hangileri gecikti.
- **Kalite klasörü:** formlara bakma, düzenleme, hastane adı ve logosuyla yazdırma, uygulamada doldurma.
- **Defterler:** DÖF, istenmeyen olay, eğitim, komite kararları, cihaz kalibrasyonu, el hijyeni gözlemi, göstergeler.
- **Öz değerlendirme:** 523 SKS standardı ve kalite puanı.

Kayıtlar yalnız kullanılan bilgisayarın tarayıcısında durur, internete gönderilmez. "Dosyaya kaydet" kayıtları HTML dosyasının içine yazar. Hasta adı, T.C. kimlik no ve tanı yazılmamalıdır.

**Kayıt yazılmış HTML dosyasını bu depoya yüklemeyin.** Başkasına vermek için Ayarlar'daki "Paylaşım kopyası"nı kullanın.

## Klasörler

| Yol | İçerik |
|---|---|
| `Kalite Klasörü Takip.html` | Kullanılacak uygulama |
| `Word Formları/` | Aynı belgelerin düzenlenebilir Word kopyaları |
| `icerik/` | Belgelerin kaynağı; her klasör için bir JSON dosyası |
| `veri/` | Birimler, göstergeler, takip ayarları, onay isteyen belgeler, kaynak listesi, içerik şeması (`SEMA.md`) |
| `src/` | Uygulamanın HTML, CSS ve JavaScript kodu |
| `ortak/` | Kayıtsız paylaşım kopyası üreten yardımcı |
| `test/` | İşlev testleri |

## Geliştirme

Windows, Python 3 ve Microsoft Edge gerekir.

```
python build.py            # uygulamayı üretir
python build.py --test     # test/derleme.html üretir
python test/test.py        # işlev testleri

pip install python-docx
python word_uret.py --kurum "Örnek Devlet Hastanesi"   # Word formlarını kurum adıyla üretir
python word_sigdir.py gecici                           # üretir, sayfaya sığmayanları sıkıştırır (Word gerekir)
```

İçerik `icerik/` altında değiştirilir, sonra uygulama ve Word dosyaları yeniden üretilir.

## Dayanak

Standart kodları Sağlıkta Kalite Standartları Hastane Sürüm 6.1'e (2020), göstergeler Gösterge Yönetimi Rehberi 3.0'a (2024) göredir. Standart metinleri buraya kopyalanmadı; başlıklar kısaltmadır. Yönetmelik ve rehberlerin adresleri uygulamanın "Nasıl Kullanılır" sayfasında ve `veri/kaynaklar.json` dosyasındadır. Kullanmadan önce mevzuatın güncel olduğunu kontrol edin.
