/* Önerme havuzları. Her yanlış önerme, aynı gruptaki (g) doğru önermenin tek noktada bozulmuş hâlidir;
   böylece çeldirici konu dışına çıkmaz. Aynı gruptan iki önerme aynı soruda birlikte kullanılmaz. */
(function (E) {
  "use strict";
  const P = (g, d, t, n) => ({ g, d, t, n });
  E.HAVUZ = {
    r2: [
      P('tanim', 1, 'R², bağımlı değişkendeki toplam değişimin modeldeki açıklayıcı değişken(ler) tarafından açıklanan oranını gösterir.', 'Tanımın kendisidir.'),
      P('tanim', 0, 'R², açıklayıcı değişkendeki toplam değişimin bağımlı değişken tarafından açıklanan oranını gösterir.', 'Roller ters çevrilmiş: açıklanan, bağımlı değişkendeki değişimdir.'),
      P('formul', 1, 'R² = AKT / TKT = 1 − KKT / TKT biçiminde hesaplanır.', 'TKT = AKT + KKT olduğundan iki yazım aynıdır.'),
      P('formul', 0, 'R² = KKT / TKT biçiminde hesaplanır.', 'KKT / TKT açıklanamayan oranı verir; R² = 1 − KKT / TKT.'),
      P('formul', 0, 'R² = AKT / KKT biçiminde hesaplanır.', 'Payda TKT olmalıdır.'),
      P('tam', 1, 'Bütün gözlemler tahmin edilen regresyon doğrusu üzerindeyse KKT = 0 ve R² = 1 olur.', 'Kalıntıların hepsi sıfırsa açıklanamayan değişim kalmaz.'),
      P('tam', 0, 'Bütün gözlemler tahmin edilen regresyon doğrusu üzerindeyse AKT = 0 ve R² = 0 olur.', 'Bu durumda sıfır olan KKT’dir; R² = 1 olur.'),
      P('aralik', 1, 'Sabit terimli bir modelde R², 0 ile 1 arasında değer alır.', 'AKT hiçbir zaman TKT’den büyük ve negatif olamaz.'),
      P('aralik', 0, 'R², −1 ile +1 arasında değer alır.', 'Bu aralık korelasyon katsayısına aittir. R² kareler toplamlarının oranıdır; 0 ile 1 arasındadır.'),
      P('yon', 1, 'R² ilişkinin yönü hakkında bilgi vermez; yön, eğim katsayısının işaretinden okunur.', 'R² karelerden oluşur, işaret taşımaz.'),
      P('yon', 0, 'Eğimi negatif olan bir modelde R² de negatif olur.', 'R² işaret taşımaz; negatif eğimli modelde de 0 ile 1 arasındadır.'),
      P('sifir', 1, 'Basit regresyonda R² = 0 ise tahmin edilen eğim katsayısı da sıfırdır.', 'Basit regresyonda AKT = β̂₁² · Σ(X − X̄)²; AKT = 0 ancak β̂₁ = 0 iken olur.'),
      P('sifir', 0, 'Basit regresyonda R² = 0 ise iki değişken arasında hiçbir türden ilişki yoktur.', 'R² yalnız doğrusal ilişkiyi ölçer; doğrusal olmayan (örneğin U biçimli) bir ilişki varken de R² = 0 olabilir.'),
      P('birim', 1, 'Açıklayıcı değişkenin ölçü birimi değiştirilirse (örneğin bin ₺ yerine ₺) R² değişmez.', 'Birim değişince eğim değişir ama açıklanan oran aynı kalır.'),
      P('birim', 0, 'Açıklayıcı değişkenin ölçü birimi bin ₺ yerine ₺ yapılırsa R² de 1000 kat küçülür.', 'R² birimsiz bir orandır; ölçek değişiminden etkilenmez.'),
      P('r', 1, 'Basit regresyonda R², iki değişken arasındaki korelasyon katsayısının karesine eşittir.', 'Basit regresyonda R² = r².'),
      P('r', 0, 'Basit regresyonda R² = 0,64 ise korelasyon katsayısı kesinlikle +0,8’dir.', 'r = −0,8 de olabilir. İşaret eğimin işaretinden okunur.'),
      P('ekle', 1, 'Modele yeni bir açıklayıcı değişken eklendiğinde R² düşmez.', 'Yeni değişken KKT’yi artıramaz; R² aynı kalır ya da artar.'),
      P('ekle', 0, 'Modele eklenen yeni değişken bağımlı değişkeni etkilemiyorsa R² düşer.', 'R² düşmez; en kötü durumda aynı kalır. Bu yüzden değişken eklemenin bedelini cezalandıran düzeltilmiş R² kullanılır.'),
      P('neden', 1, 'Yüksek bir R² tek başına nedensellik kanıtı değildir.', 'R² uyumu ölçer; neyin neye yol açtığını söylemez.'),
      P('neden', 0, 'R² yüksekse açıklayıcı değişkenin bağımlı değişkeni etkilediği kanıtlanmış olur.', 'R² uyumu ölçer; nedensellik kanıtı değildir.'),
      P('uyum', 1, 'R², sıradan en küçük kareler doğrusunun gözlemlere ne kadar iyi uyduğunu ölçer.', 'R² uyum iyiliği ölçüsüdür.'),
      P('uyum', 0, 'R², gözlenen değerler ile tahmin edilen değerler arasındaki farkların toplamıdır.', 'Bu farkların toplamı (kalıntıların toplamı) zaten sıfırdır; R² bir orandır.')
    ],
    ols: [
      P('amac', 1, 'Sıradan en küçük kareler, kalıntıların kareleri toplamını en küçük yapan katsayıları bulur.', 'Yöntemin adı buradan gelir.'),
      P('amac', 0, 'Sıradan en küçük kareler, kalıntıların toplamını en küçük yapan katsayıları bulur.', 'Kalıntıların toplamı her zaman sıfırdır; en küçük yapılan, kareler toplamıdır.'),
      P('nokta', 1, 'Sıradan en küçük kareler doğrusu (X̄, Ȳ) noktasından geçer.', 'β̂₀ = Ȳ − β̂₁X̄ olduğundan doğru ortalamalar noktasından geçer.'),
      P('nokta', 0, 'Sıradan en küçük kareler doğrusu her zaman (0, 0) noktasından geçer.', 'Doğru ortalamalar noktasından geçer; sabit sıfır değilse orijinden geçmez.'),
      P('toplam', 1, 'Sabit terimli modelde sıradan en küçük kareler kalıntılarının toplamı sıfırdır.', 'Σû = 0.'),
      P('toplam', 0, 'Sıradan en küçük kareler kalıntılarının kareleri toplamı sıfırdır.', 'Sıfır olan kalıntıların toplamıdır; kareleri toplamı (KKT) gözlemler doğru üzerinde değilse pozitiftir.'),
      P('formul', 1, 'Eğim tahmini β̂₁ = Σ(X − X̄)(Y − Ȳ) / Σ(X − X̄)² formülüyle hesaplanır.', 'Pay ortak değişim, payda açıklayıcı değişkenin kendi değişimidir.'),
      P('formul', 0, 'Eğim tahmini β̂₁ = Σ(X − X̄)² / Σ(X − X̄)(Y − Ȳ) formülüyle hesaplanır.', 'Pay ile payda ters yazılmış.'),
      P('sabit', 1, 'Sabit tahmini β̂₀ = Ȳ − β̂₁X̄ formülüyle hesaplanır.', 'Doğrunun ortalamalar noktasından geçmesinin sonucudur.'),
      P('sabit', 0, 'Sabit tahmini β̂₀ = Ȳ + β̂₁X̄ formülüyle hesaplanır.', 'İşaret hatalı: β̂₀ = Ȳ − β̂₁X̄.'),
      P('mavi', 1, 'Gauss – Markov varsayımları altında sıradan en küçük kareler tahmincileri, doğrusal ve sapmasız tahminciler içinde en küçük varyanslı olanlardır.', 'Gauss – Markov teoreminin sonucudur.'),
      P('mavi', 0, 'Gauss – Markov varsayımları altında sıradan en küçük kareler tahmincileri sapmalıdır ama varyansları en küçüktür.', 'Bu varsayımlar altında tahminciler sapmasızdır.'),
      P('dikey', 1, 'Kalıntılar, gözlemlerin tahmin doğrusuna olan dikey uzaklıklarıdır.', 'Kalıntı Y − Ŷ’dir; bağımlı değişken ekseni yönünde ölçülür.'),
      P('xu', 1, 'Sıradan en küçük kareler kalıntıları ile açıklayıcı değişken arasındaki örneklem kovaryansı sıfırdır.', 'Birinci sıra koşullarından biri: Σ X · û = 0.'),
      P('xu', 0, 'Sıradan en küçük kareler kalıntıları açıklayıcı değişken büyüdükçe büyür.', 'Kalıntılar ile açıklayıcı değişken arasındaki örneklem kovaryansı her zaman sıfırdır.'),
      P('akrf', 1, 'Ana kütle regresyon fonksiyonu bilinmez; örneklem regresyon fonksiyonu onun eldeki veriden yapılan tahminidir.', 'β₀ ve β₁ bilinmeyen parametreler, β̂₀ ve β̂₁ onların tahminleridir.'),
      P('akrf', 0, 'Örneklem regresyon fonksiyonu, farklı örneklemlerde hep aynı çıkar.', 'Her örneklem farklı tahmin verir; değişmeyen ana kütle fonksiyonudur.'),
      P('orijin', 1, 'Sabit terimi olmayan (orijinden geçen) bir modelde kalıntıların toplamı sıfır olmak zorunda değildir.', 'Σû = 0 sonucu sabit terimden gelir.'),
      P('orijin', 0, 'Kuram sabitin sıfır olduğunu söylemiyorsa bile sabit terimi modelden çıkarmak tahminleri iyileştirir.', 'Gerçek sabit sıfır değilse sabiti atmak eğimi sapmalı yapar.'),
      P('dikey', 0, 'Kalıntılar, gözlemlerin tahmin doğrusuna olan dik (en kısa) uzaklıklarıdır.', 'Doğruya dik uzaklık değil, dikey (Y ekseni yönünde) uzaklıktır.'),
      P('kalinti', 1, 'Kalıntı (û), gözlenen değer ile tahmin edilen değer arasındaki farktır.', 'û = Y − Ŷ.'),
      P('kalinti', 0, 'Kalıntı (û), gözlenen değer ile anakütle regresyon doğrusunun değeri arasındaki farktır.', 'Bu fark hata terimidir (u) ve gözlenemez. Kalıntı, tahmin edilen doğruya göre hesaplanır.'),
      P('ort', 1, 'Regresyon, açıklayıcı değişkenin belirli bir değerinde bağımlı değişkenin ortalama değerini tahmin eder.', 'Regresyon koşullu ortalamayı tahmin eder.'),
      P('ort', 0, 'Regresyon, açıklayıcı değişkenin belirli bir değerinde her bir gözlemin değerini hatasız tahmin eder.', 'Tahmin ortalama değerdir; tek tek gözlemler doğrunun çevresine dağılır.')
    ],
    tanim: [
      P('ekon', 1, 'Ekonometri, iktisadi kuram ve hipotezlerin verilerle sınanmasına olanak sağlar.', 'Ekonometrinin temel amacıdır.'),
      P('ekon', 0, 'Ekonometri, matematiksel iktisadın bir alt bilim dalıdır.', 'Ekonometri iktisat, matematik ve istatistiği birleştiren ayrı bir alandır; matematiksel iktisadın alt dalı değildir.'),
      P('kelime', 1, 'Ekonometri kelime anlamıyla “ekonomik ölçüm” demektir.', 'Yunanca oikonomia (ekonomi) ve metron (ölçü).'),
      P('veri', 1, 'Ekonometri, iktisadi değişkenlere ait verilerle değişkenler arasındaki ilişkileri sayısal olarak tahmin eder.', 'Kuramın söylediği ilişkiye sayısal büyüklük kazandırır.'),
      P('veri', 0, 'Ekonometri yalnız kuramsal modeller kurar; veri kullanmaz.', 'Ekonometrinin özü veriyle tahmin ve sınamadır.'),
      P('kor', 1, 'Korelasyon analizi, iki değişken arasındaki doğrusal ilişkinin gücünü ve yönünü ölçer.', 'Korelasyonun amacı budur.'),
      P('kor', 0, 'Korelasyon analizi, bağımlı ve bağımsız değişken arasındaki nedensellik ilişkisini araştırır.', 'Korelasyonda bağımlı ya da bağımsız ayrımı yoktur ve nedensellik araştırılmaz.'),
      P('asim', 1, 'Regresyon analizinde asimetri vardır: bir değişken açıklanan, diğeri açıklayıcıdır.', 'Korelasyondan farkı budur.'),
      P('asim', 0, 'Korelasyon analizinde de regresyondaki gibi bağımlı ve bağımsız değişken ayrımı yapılır.', 'Korelasyon simetriktir: r(X, Y) = r(Y, X).'),
      P('aralik', 1, 'Korelasyon katsayısı −1 ile +1 arasında değer alır.', 'Standartlaştırılmış bir ölçüdür.'),
      P('aralik', 0, 'Korelasyon katsayısı 0 ile 1 arasında değer alır.', 'Negatif ilişkide korelasyon negatiftir; aralık −1 ile +1’dir.'),
      P('birim', 1, 'Kovaryans değişkenlerin ölçü birimine bağlıdır; korelasyon katsayısı birimsizdir.', 'Korelasyon, kovaryansın standart sapmalara bölünmüş hâlidir.'),
      P('birim', 0, 'Korelasyon katsayısı değişkenlerin ölçü birimine bağlıdır; kovaryans birimsizdir.', 'Tersi doğrudur.'),
      P('olas', 1, 'Klasik regresyon modelinde bağımlı değişken olasılıklıdır; açıklayıcı değişkenin değerleri tekrarlanan örneklemelerde sabit kabul edilir.', 'Hata terimi yüzünden bağımlı değişken rassaldır.'),
      P('ceteris', 1, 'Ceteris paribus, diğer etkenler sabitken bir değişkenin etkisini incelemek demektir.', 'Çoklu regresyondaki katsayı yorumunun temelidir.'),
      P('ceteris', 0, 'Ceteris paribus, bütün değişkenlerin aynı anda değiştiği durumdaki toplam etkiyi ifade eder.', 'Tam tersine, diğer etkenleri sabit tutmak demektir.'),
      P('kelime', 0, 'Ekonometri kelime anlamıyla “ekonomik tahmin” demektir.', 'Kelime anlamı “ekonomik ölçüm”dür: oikonomia (ekonomi) ve metron (ölçü).'),
      P('disiplin', 1, 'Ekonometri iktisat kuramını, matematiği ve istatistiği bir arada kullanır.', 'Kuram ilişkiyi önerir, matematik onu denkleme döker, istatistik veriyle tahmin eder ve sınar.'),
      P('disiplin', 0, 'Ekonometri, istatistiğin iktisadi kuramdan bağımsız bir alt dalıdır.', 'Ekonometri iktisat kuramından yola çıkar; kuramsız bir istatistik dalı değildir.'),
      P('olas', 0, 'Klasik regresyon modelinde açıklayıcı değişken olasılıklı, bağımlı değişken olasılıksızdır.', 'Tersi: bağımlı değişken hata terimini içerdiği için olasılıklıdır; açıklayıcı değişkenin değerleri sabit kabul edilir.'),
      P('kor', 1, 'Korelasyon katsayısının yüksek olması, değişkenlerden birinin diğerine neden olduğunu göstermez.', 'Ortak bir etken iki değişkeni birlikte hareket ettirebilir.'),
      P('esanli', 1, 'Eşanlı denklem modellerinde değişkenler arasında karşılıklı neden – sonuç ilişkisi vardır ve değişkenler birlikte belirlenir.', 'Arz ve talep denklemlerinde fiyat ile miktarın birlikte belirlenmesi bunun örneğidir.'),
      P('esanli', 0, 'Eşanlı denklem modeli, tek bir bağımlı değişkenin tek bir denklemle açıklandığı modeldir.', 'Bu tek denklemli modeldir. Eşanlı modelde birden çok denklem ve karşılıklı belirlenen değişkenler vardır.'),
      P('sahte', 1, 'Zamanla birlikte yükselen ama aralarında gerçek bir bağ olmayan iki seriyle kurulan regresyon, yüksek R² verse de sahte regresyon olabilir.', 'Ortak eğilim, gerçek bir ilişki olmadan uyumu yüksek gösterir.'),
      P('sahte', 0, 'İki zaman serisi arasındaki regresyonda R² yüksekse aralarında gerçek bir ilişki olduğu kesindir.', 'İki seri yalnız zamanla birlikte yükseldiği için de yüksek R² çıkabilir: sahte regresyon.')
    ],
    varsayim: [
      P('dogrusal', 1, 'Model parametrelerde doğrusaldır.', 'Birinci varsayım.'),
      P('dogrusal', 0, 'Model değişkenlerde de doğrusal olmak zorundadır; bu yüzden değişkenlerin logaritması alınamaz.', 'Doğrusallık parametrelerde aranır. Değişkenlerin logaritması alınabilir.'),
      P('rassal', 1, 'Anakütle modelini izleyen rassal bir örneklem vardır.', 'Rassal örnekleme varsayımı.'),
      P('degisim', 1, 'Açıklayıcı değişkenin örneklemdeki değerlerinin hepsi aynı değildir.', 'Aksi hâlde Σ(X − X̄)² = 0 olur ve eğim hesaplanamaz.'),
      P('degisim', 0, 'Açıklayıcı değişkenin örneklemdeki değerlerinin hepsi aynı olmalıdır.', 'Tersine, değerler değişmezse eğim hesaplanamaz.'),
      P('kso', 1, 'Açıklayıcı değişken verildiğinde hata teriminin beklenen değeri sıfırdır.', 'Koşullu sıfır ortalama: E(u | X) = 0.'),
      P('kso', 0, 'Açıklayıcı değişken verildiğinde hata teriminin beklenen değeri −1 ile +1 arasındadır.', 'Beklenen değer sıfırdır.'),
      P('sv', 1, 'Açıklayıcı değişken verildiğinde hata teriminin varyansı sabittir.', 'Sabit varyans varsayımı.'),
      P('sv', 0, 'Açıklayıcı değişken verildiğinde hata terimi değişen varyansa sahiptir.', 'Varsayım sabit varyanstır; değişen varyans bu varsayımın ihlalidir.'),
      P('normal', 0, 'Gauss – Markov varsayımları arasında hata teriminin normal dağılması da vardır.', 'Normallik Gauss – Markov teoremi için gerekmez; t ve F testleri için ayrıca eklenen bir varsayımdır.'),
      P('ybag', 0, 'Bağımlı değişkenin örneklem ortalaması sıfır olmalıdır.', 'Varsayım hata teriminin koşullu ortalamasıyla ilgilidir; bağımlı değişkenin ortalaması herhangi bir değer olabilir.')
    ],
    gm: [
      P('tam', 1, 'Tam çoklu doğrusallık varsa sıradan en küçük kareler katsayıları tek biçimde hesaplanamaz.', 'Bir değişken diğerlerinin tam doğrusal birleşimiyse etkiler birbirinden ayrılamaz.'),
      P('yuksek', 1, 'Açıklayıcı değişkenler arasındaki yüksek ama tam olmayan korelasyon tahmincileri sapmalı yapmaz.', 'Varsayım yalnız tam doğrusal bağda bozulur; yüksek korelasyon varyansı büyütür.'),
      P('yuksek', 0, 'Açıklayıcı değişkenler arasında 0,95 düzeyinde korelasyon olması tam çoklu doğrusallık varsayımını ihlal eder.', '0,95 yüksek ama tam değildir.'),
      P('dv', 1, 'Değişen varyans altında katsayı tahminleri sapmasız kalır; ancak standart hatalar güvenilmez olur.', 'Sabit varyans sapmasızlık için gerekmez; etkinlik ve standart hatalar etkilenir.'),
      P('dv', 0, 'Değişen varyans sıradan en küçük kareler katsayı tahminlerini sapmalı yapar.', 'Değişen varyans sapma yaratmaz; en küçük varyanslı olma özelliği kaybolur.'),
      P('ihmal', 1, 'Bağımlı değişkeni etkileyen bir değişken ihmal edilirse ve bu değişken modeldeki bir açıklayıcı değişkenle ilişkiliyse tahminler sapmalı olur.', 'İhmal edilen değişken sapmasının iki koşulu birlikte sağlanıyor.'),
      P('ihmal', 0, 'İhmal edilen değişken modeldeki açıklayıcı değişkenlerle ilişkisiz olsa bile eğim tahmini sapmalı olur.', 'İlişkisizse ihmal edilen etki hata terimine geçer ama eğimi saptırmaz.'),
      P('ihmalkso', 1, 'Modeldeki bir değişkenle ilişkili önemli bir etkenin ihmal edilmesi koşullu sıfır ortalama varsayımını bozar.', 'İhmal edilen etken hata terimine geçer ve hata terimi açıklayıcı değişkenle ilişkili hâle gelir.'),
      P('ilgisiz', 1, 'Modele ilgisiz bir değişken eklemek katsayı tahminlerini sapmalı yapmaz; ancak varyanslarını artırabilir.', 'Gereksiz değişken sapma değil, verimsizlik yaratır.'),
      P('ilgisiz', 0, 'Modele ilgisiz bir değişken eklemek katsayı tahminlerini sapmalı yapar.', 'İlgisiz değişkenin gerçek katsayısı sıfırdır; tahminler sapmasız kalır.'),
      P('kare', 0, 'Gelir ve gelirin karesi aynı modelde yer alırsa tam çoklu doğrusallık oluşur.', 'Kare alma doğrusal dönüşüm değildir; tam doğrusal bağ yoktur.'),
      P('kare', 1, 'Gelir ve gelirin karesinin aynı modelde yer alması tam çoklu doğrusallık yaratmaz.', 'İkisi arasındaki bağ doğrusal değildir.'),
      P('sv', 1, 'Sabit varyans varsayımı, hata teriminin varyansının açıklayıcı değişkenin her değerinde aynı olmasını ister.', 'Varsayımın tanımıdır.'),
      P('sv', 0, 'Sabit varyans varsayımı, bağımlı değişkenin örneklemdeki varyansının sabit olmasını ister.', 'Söz konusu olan hata teriminin koşullu varyansıdır.')
    ],
    ilgisiz: [
      P('', 1, 'Katsayı tahminlerinin varyansı artabilir.', 'Gereksiz değişken tahminin kesinliğini azaltır.'),
      P('', 1, 'Standart hatalar büyüyebilir; t ve F testlerine güven azalır.', 'Büyüyen varyansın sonucudur.'),
      P('', 1, 'R² aynı kalır ya da artar, azalmaz.', 'Değişken eklemek KKT’yi artıramaz.'),
      P('', 1, 'Gerçekte etkili bir değişkenin anlamsız görünme riski artar.', 'Büyüyen standart hatalar ikinci tür hata riskini artırır.'),
      P('', 0, 'Katsayı tahminleri sapmalı hâle gelir.', 'İlgisiz değişken sapma yaratmaz; yalnız verimliliği düşürür.'),
      P('', 0, 'R² mutlaka düşer.', 'R² düşmez.'),
      P('', 0, 'Diğer katsayıların standart hataları kesinlikle küçülür.', 'Tersine, standart hatalar büyüyebilir.'),
      P('', 0, 'İlgisiz değişkenin katsayı tahmini her örneklemde tam olarak sıfır çıkar.', 'Gerçek katsayı sıfırdır; tahmin ortalamada sıfırdır ama tek bir örneklemde tam sıfır çıkmaz.')
    ]
  };
  // Nicel – nitel veri, deneysel veri, veri yapısı
  E.HAVUZ.veri2 = [
    P('nitel', 1, 'Cinsiyet, 1 ve 0 ile kodlansa da nitel bir değişkendir.', 'Sayıyla kodlamak niteliği değiştirmez; sayılar yalnız etikettir.'),
    P('nitel', 0, 'Nitel bir değişken sayılarla kodlandığında nicel değişkene dönüşür.', 'Kodlar etiket olarak kalır; ortalaması alınan sayı bir miktar ölçmez.'),
    P('gelir', 1, 'Kişi başına düşen gelir nicel bir değişkendir.', 'Sayısal olarak ölçülür ve aritmetik işlem anlamlıdır.'),
    P('gelir', 0, 'Kişi başına düşen gelir nitel veri türüne örnektir.', 'Gelir sayısal olarak ölçülür; niceldir.'),
    P('sira', 1, 'Eğitim düzeyi (ilkokul, lise, üniversite) sıralanabilen ama aralıkları eşit olmayan nitel bir değişkendir.', 'Sıra vardır ama “lise − ilkokul” farkı bir miktar ölçmez.'),
    P('sira', 0, 'Eğitim düzeyi (ilkokul, lise, üniversite) 1, 2, 3 diye kodlanırsa üniversite mezununun eğitimi ilkokul mezununun üç katı olur.', 'Kodlar yalnız sıra bildirir; oran ya da fark anlamı taşımaz.'),
    P('deney', 1, 'İktisadi verilerin büyük bölümü deneysel olmayan (gözlemsel) veridir.', 'Faiz, gelir ya da kur araştırmacı tarafından rastgele atanamaz; olduğu gibi gözlenir.'),
    P('deney', 0, 'Bankanın kayıtlarından derlenen kredi notu ve faiz verisi deneysel veridir.', 'Kredi notları rastgele atanmamıştır; kayıttan derlenen veri gözlemseldir.'),
    P('rastgele', 1, 'Deneysel veride “ceteris paribus” koşulu rastgele atama sayesinde kendiliğinden sağlanmaya yaklaşır.', 'Rastgele atanan gruplar diğer özelliklerde ortalamada benzer olur.'),
    P('rastgele', 0, 'Gözlemsel veride iki grup arasındaki ortalama fark her zaman nedensel etkiyi gösterir.', 'Gruplar başka özelliklerde de farklı olabilir; fark nedensel olmayabilir.'),
    P('havuz', 1, 'Her yıl farklı hanelerle yapılan anketlerin birleştirilmesiyle havuzlanmış yatay kesit verisi elde edilir.', 'Birden çok dönem vardır ama aynı birimler izlenmez.'),
    P('havuz', 0, 'Her yıl farklı hanelerle yapılan anketlerin birleştirilmesiyle panel veri elde edilir.', 'Panel için aynı birimlerin her dönem yeniden gözlenmesi gerekir.'),
    P('panel', 1, 'Panel veride aynı birimler (il, firma, hane) birden çok dönemde yeniden gözlenir.', 'Panelin tanımıdır.'),
    P('panel', 0, 'Panel veride her dönem farklı birimler gözlenir.', 'Bu havuzlanmış yatay kesittir.')
  ];
  // Tahmincinin özellikleri
  E.HAVUZ.tahminci = [
    P('sapmasiz', 1, 'Bir tahminci, beklenen değeri gerçek parametreye eşitse sapmasızdır.', 'E(β̂₁) = β₁: çok sayıda örneklemde ortalama tahmin gerçek değere eşittir.'),
    P('sapmasiz', 0, 'Bir tahminci, her örneklemde gerçek parametreye eşit sonuç veriyorsa sapmasızdır.', 'Sapmasızlık tek örneklemle değil, ortalamayla ilgilidir; tek tek tahminler gerçek değerden sapabilir.'),
    P('tutarli', 1, 'Tutarlı bir tahminci, örneklem büyüdükçe gerçek parametreye yaklaşır.', 'Örneklem büyüdükçe tahminin dağılımı gerçek değer çevresinde daralır.'),
    P('tutarli', 0, 'Tutarlı bir tahminci, küçük örneklemlerde de her zaman sapmasızdır.', 'Tutarlılık büyük örneklem özelliğidir; küçük örneklemde sapma olabilir.'),
    P('etkin', 1, 'Sapmasız tahminciler arasında varyansı en küçük olan, en etkin tahmincidir.', 'Etkinlik, tahminin gerçek değer çevresinde ne kadar az dağıldığıdır.'),
    P('etkin', 0, 'Varyansı en küçük olan tahminci, sapmalı olsa bile her zaman en iyi tahmincidir.', 'Gauss – Markov teoremi “en iyi”yi sapmasız tahminciler arasında tanımlar.'),
    P('mavi', 1, 'Gauss – Markov varsayımları altında sıradan en küçük kareler tahmincisi en iyi doğrusal sapmasız tahmincidir.', 'Teoremin sonucu: doğrusal ve sapmasız tahminciler içinde en küçük varyanslı olandır.'),
    P('mavi', 0, 'Gauss – Markov teoremi, sıradan en küçük kareler tahmincisinin bütün tahminciler içinde en küçük varyanslı olduğunu söyler.', 'Teorem karşılaştırmayı yalnız doğrusal ve sapmasız tahminciler arasında yapar.'),
    P('ad', 1, 'Gauss – Markov teoremi adını Carl Friedrich Gauss ile Andrey Markov’dan alır.', 'İki matematikçinin adıyla anılır.'),
    P('ad', 0, 'Gauss – Markov teoremi adını Carl Friedrich Gauss ile Pierre-Simon Laplace’tan alır.', 'İkinci ad Andrey Markov’dur.'),
    P('n', 1, 'Diğer her şey aynıyken gözlem sayısı arttıkça eğim tahmininin varyansı küçülür.', 'Σ(X − X̄)² gözlem sayısıyla büyür; Var(β̂₁) = σ² / Σ(X − X̄)².'),
    P('n', 0, 'Gözlem sayısı arttıkça eğim tahmininin varyansı büyür.', 'Tersi: daha çok bilgi daha kesin tahmin demektir.'),
    P('sst', 1, 'Açıklayıcı değişkenin değerleri ne kadar yayılmışsa eğim o kadar kesin tahmin edilir.', 'Paydadaki Σ(X − X̄)² büyür, Var(β̂₁) küçülür.'),
    P('sst', 0, 'Açıklayıcı değişkenin değerleri birbirine ne kadar yakınsa eğim o kadar kesin tahmin edilir.', 'Tersi: değerler toplanınca Σ(X − X̄)² küçülür ve varyans büyür.'),
    P('sigma', 1, 'Hata teriminin varyansı büyüdükçe eğim tahmininin varyansı da büyür.', 'σ² formülün payındadır: Var(β̂₁) = σ² / Σ(X − X̄)².'),
    P('sigma', 0, 'Hata teriminin varyansı eğim tahmininin varyansını etkilemez.', 'σ² formülün payındadır; doğrudan etkiler.'),
    P('param', 1, 'β₁ bilinmeyen bir sabittir; β̂₁ ise örneklemden örnekleme değişen bir rassal değişkendir.', 'Parametre ile tahminci arasındaki fark budur.'),
    P('param', 0, 'β₁ örneklemden örnekleme değişir; β̂₁ ise sabittir.', 'Roller ters: değişen tahmindir.')
  ];
  // Değişken eklemek ve düzeltilmiş R²
  E.HAVUZ.r2ek = [
    P('dusmez', 1, 'Modele açıklayıcı değişken eklendiğinde R² aynı kalır ya da artar; asla azalmaz.', 'Yeni değişken KKT’yi artıramaz.'),
    P('dusmez', 0, 'Modele ilgisiz bir değişken eklenirse R² azalır.', 'R² azalmaz; bu yüzden R² ile model karşılaştırmak yanıltıcı olabilir.'),
    P('ceza', 1, 'Düzeltilmiş R², eklenen her değişken için bir serbestlik derecesi bedeli öder.', 'R̄² = 1 − (1 − R²) · (n − 1) / (n − k − 1).'),
    P('ceza', 0, 'Düzeltilmiş R², değişken sayısından bağımsız olarak R²’ye eşittir.', 'Değişken sayısı (k) arttıkça düzeltme büyür.'),
    P('dusebilir', 1, 'Katkısı küçük bir değişken eklendiğinde düzeltilmiş R² düşebilir.', 'R²’deki küçük artış serbestlik kaybını karşılamazsa R̄² düşer.'),
    P('dusebilir', 0, 'Düzeltilmiş R² de R² gibi değişken eklendiğinde hiç düşmez.', 'Düşebilir; değişken sayısını cezalandırması bu yüzdendir.'),
    P('kucuk', 1, 'Düzeltilmiş R² hiçbir zaman R²’den büyük olamaz.', '(n − 1) / (n − k − 1) ≥ 1 olduğundan.'),
    P('kucuk', 0, 'Düzeltilmiş R² her zaman R²’den büyüktür.', 'Tersi: eşit ya da küçüktür.'),
    P('negatif', 1, 'Düzeltilmiş R² negatif değer alabilir.', 'R² çok düşük ve değişken sayısı yüksekse formül sıfırın altına iner.'),
    P('negatif', 0, 'Düzeltilmiş R² de R² gibi her zaman 0 ile 1 arasındadır.', 'Negatif olabilir.'),
    P('karsi', 1, 'Aynı bağımlı değişkenli, farklı sayıda açıklayıcı içeren modelleri karşılaştırırken düzeltilmiş R² daha uygundur.', 'R² değişken eklendikçe kendiliğinden yükselir.'),
    P('karsi', 0, 'Bağımlı değişkenleri farklı iki modelin R² değerleri doğrudan karşılaştırılabilir.', 'R² farklı bağımlı değişkenlerin toplam değişimine göre hesaplanır; karşılaştırma anlamsızdır (örneğin Y ile ln Y).')
  ];
  // Hata terimi
  E.HAVUZ.hata = [
    P('icerik', 1, 'Hata terimi, bağımlı değişkeni etkileyen ama modelde yer almayan bütün etkenleri içerir.', 'Gözlenemeyen ya da modele konmamış her şey u’nun içindedir.'),
    P('icerik', 0, 'Hata terimi yalnız ölçüm hatalarından oluşur.', 'Ölçüm hataları da içindedir ama asıl içerik modele konmamış etkenlerdir.'),
    P('gozlem', 1, 'Hata terimi gözlenemez; kalıntı ise tahminden sonra hesaplanabilir.', 'û = Y − Ŷ hesaplanır; u bilinmeyen parametrelere bağlıdır.'),
    P('gozlem', 0, 'Hata terimi, tahminden sonra Y − Ŷ farkı olarak hesaplanır.', 'Bu fark kalıntıdır; hata terimi gözlenemez.'),
    P('iliski', 1, 'Hata terimindeki bir etken açıklayıcı değişkenle ilişkiliyse eğim tahmini sapmalı olur.', 'Koşullu sıfır ortalama varsayımı bozulur.'),
    P('iliski', 0, 'Hata terimindeki etkenler bağımlı değişkeni etkilediği sürece eğim tahmini her durumda sapmalı olur.', 'Yalnız açıklayıcı değişkenle ilişkili olan etkenler sapma yaratır.'),
    P('dusukr2', 1, 'R²’nin düşük olması, hata teriminde bağımlı değişkeni etkileyen çok etken olduğunu gösterir.', '1 − R², açıklanamayan değişimin payıdır.'),
    P('dusukr2', 0, 'R² düşükse hata terimi açıklayıcı değişkenle ilişkili demektir.', 'Düşük R² sapma kanıtı değildir; yalnız açıklanamayan değişimin büyük olduğunu söyler.'),
    P('ortalama', 1, 'Sabit terimli modelde hata teriminin ortalamasının sıfır olduğunu varsaymak bir kayıp yaratmaz; sıfır olmayan ortalama sabit terime katılır.', 'E(u) = 0 varsayımı sabit terim sayesinde zararsızdır.'),
    P('ortalama', 0, 'Hata teriminin ortalaması sıfır değilse sabit terimli modelde bile bütün katsayılar sapmalı olur.', 'Sabit ortalama sabit terime katılır; eğim etkilenmez.'),
    P('rastlanti', 1, 'İnsan davranışındaki öngörülemeyen rastlantı da hata teriminin bir parçasıdır.', 'Aynı özellikteki iki kişi farklı kararlar verebilir; bu fark u’dadır.'),
    P('rastlanti', 0, 'Yeterince değişken eklenirse hata terimi her zaman tamamen ortadan kalkar.', 'Davranıştaki rastlantı ve ölçüm hataları hep kalır.')
  ];
  // Sapma nedeni önermeleri: "Hangileri sıradan en küçük kareler tahmincilerini sapmalı yapabilir?"
  E.SAPMA = [
    { d: 1, t: 'Bağımlı değişkeni etkileyen ve modeldeki açıklayıcı değişkenle ilişkili bir değişkenin ihmal edilmesi', n: 'Sapma yaratır: ihmal edilen etki, ilişkili olduğu değişkenin katsayısına yüklenir.' },
    { d: 1, t: 'Hata teriminin açıklayıcı değişkenle ilişkili olması', n: 'Koşullu sıfır ortalama bozulur; sapmanın kaynağı budur.' },
    { d: 0, t: 'İki açıklayıcı değişken arasında 0,95 düzeyinde örneklem korelasyonu', n: 'Yüksek ama tam olmayan korelasyon sapma yaratmaz; varyansı büyütür.' },
    { d: 0, t: 'Değişen varyans', n: 'Sapma yaratmaz; standart hatalar ve etkinlik etkilenir.' },
    { d: 0, t: 'Modele ilgisiz bir değişken eklenmesi', n: 'Sapma yaratmaz; varyans büyüyebilir.' },
    { d: 0, t: 'Düşük bir R² değeri', n: 'Düşük uyum sapma demek değildir.' },
    { d: 0, t: 'Bağımlı değişkenin ölçü biriminin değiştirilmesi', n: 'Katsayılar orantılı değişir ama sapma oluşmaz.' }
  ];
})(window.E);
