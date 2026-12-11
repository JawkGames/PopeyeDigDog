# Popeye Dig Dog — proje notları

- Tür: klasik "toprağı kaz, düşmanı pompayla şişirip patlat, kaya düşür" oyunu; Popeye (1929) ve kendi düşmanlarımızla.
- Motor: Phaser yok; saf JavaScript + Canvas 2D (ES modülleri, derleme adımı yok). Görseller kodla çizilir; `assets/sprites/` içinde resmi olan düşmanlar resimden çizilir (`js/sprites.js`).
- Sürüm: `js/config.js` → `META.surum` (her değişiklikte artır; Android sürüm adı da buradan okunur).
- Yatay oyun. Alan yüksekliği sabit (1 gökyüzü + 1 yeryüzü + 8 toprak satırı), genişlik ekran oranına göre 16–30 sütun (`render.viewCols`); alan ekranı doldurur.

## Dosyalar
- `js/config.js` — tüm sabitler ve tablolar: `AD_CONFIG`, `PLAYER`, `ENEMY_SPECS`, `BOOST_SPECS`, `DROP_ORDER`, `WORLDS`, `TREATS`, `levelSpec(n)`, `dropFor(n)`.
- `js/world.js` — toprak modeli (kare ortası `dug` + dört yöne `stub` kolları; ince duvar ve yarım tünel korunur).
- `js/levelgen.js` — bölüm üretici (bölüm no + sütun sayısından hep aynı bölüm; tohumlu rastgele).
- `js/game.js` — kurallar: puan, çarpışma, kaya/TNT, güç düşürme, ölüm/devam. `js/player.js`, `js/enemy.js`, `js/rock.js`, `js/boosts.js`.
- `js/render.js` — çizim sırası, kazıldıkça oyulan toprak tuvali, karanlık bölüm ışığı.
- `js/cizim/` — kodla çizim: `lib.js` (ortak yardımcılar), `popeye.js`, `dusmanlar.js`, `nesneler.js` (kaya, elmas, TNT, boru, lav, ödüller, güç ikonları), `toprak.js` (toprak, üst örtü, tünel içi), `zemin.js` (gökyüzü, süsler), `sahne.js` (kapak/menü, logo, ikon).
- `js/ui.js` + `index.html` + `css/style.css` — menü, HUD, pencereler. `js/input.js` — klavye + joystick + pompa düğmesi.
- `js/ads.js` — AdMob (uygulamada gerçek reklam, tarayıcıda "TEST" perdesi). `js/platform.js` — uygulama/tarayıcı tespiti (`web-only` sınıfı uygulamada gizlenir).
- `js/audio.js` — OGG efektler + kodla çalınan özgün müzik. `js/i18n.js` + `js/lang/` — 16 dil (pencereden seçilir).
- `tools/cizimler.html` — tüm çizimlerin büyük önizlemesi. `tools/ikon_uret.py` — uygulama ikonlarını çizimden üretir.
- Geliştirici kancası: adres sonuna `?debug` → konsolda `__pdd.game`, `__pdd.ui`...

## Oynanış kuralları
- 64 bölüm = 8 dünya × 8 bölüm. Her dünya yeni bir düşman ve çevre öğesi getirir:
  1 Kumsal (köstebek, semender) · 2 Orman (solucan, kazılamayan taş) · 3 Kil (yarasa, TNT) · 4 Buz (zırhlı böcek) ·
  5 Mantar (ikiye bölünen balçık, ışınlanma borusu) · 6 Lav (kendi tünelini kazan yengeç, lav) · 7 Kristal (hayalet, karanlık bölüm, bol elmas) · 8 Altın (hepsi).
- Zıpkın düşmana saplanır; pompa tuşuna bas / basılı tut → şişer, `need` pompada patlar. Pompalamayı bırakınca söner.
- Düşmanlar ara sıra toprağın içinden "göz" olarak geçer. Son kalan düşman yeryüzüne çıkıp kaçar.
- Kayanın altı kazılıp çekilince düşer; ezdiği düşman sayısına göre puan (`ROCK_SCORES`). 2 kaya düşünce ortada ödül çıkar.
- Derin katmanda patlatmak daha çok puan (`POP_SCORES`); ateş püskürteni yandan patlatmak 2 kat.
- Müzik klasik oyundaki gibi yalnızca Popeye yürürken ilerler.
- Her bölümde 1 düşman ölünce güç düşürür (`dropFor`): sıra azdan çoğa (mıknatıs → hız → kazma → menzil → pompa → skor → yavaşlatma → kask → kalkan → çift zıpkın → can), her güç kendi içinde 1→3 kademe güçlenir. Düşen güç bölüm boyunca sürer.

## Reklam
- Kimlikler `AD_CONFIG` içinde. Geçiş: bölüm sonunda "Sonraki Bölüm"e basınca (en az 60 sn arayla, ödüllüden sonra 45 sn sessiz).
- Güç menüsü (şimşek / B tuşu): uzun ödüllü = bölüm boyunca, kısa ödüllü geçiş = `BOOST_SPECS.short` saniye. Reklam güçleri 2. kademe (`AD_TIER`).
- Bölüm sonu: uzun ödüllü ile bölüm puanını 2 katla.
- Oyun bitti: uzun reklam = öldüğün yerden aynen devam (`reviveHere`), kısa reklam = bölümün başından 1 canla (`restartStage`), reklamsız = dünyanın ilk bölümünden sıfırdan (`restartWorld`).

## Android
- Capacitor 8 + AdMob, paket `com.jawk.popeyedigdog`, yatay (sensorLandscape), gerçek tam ekran, R8 küçültme, donanım özellikleri zorunlu değil.
- `mobil` dalına gönderince GitHub Actions derler (`.github/workflows/derle.yml`, `scripts/hazirla.js`); APK + AAB "son" sürüm sayfasına yüklenir. Ortak kuruluş anahtarıyla imzalanır.
- İkonlar `android-res/`: ön katman şeffaf Popeye (`tools/ikon_uret.py`), zemin + eski tip kare/yuvarlak ikonlar ve uyarlanabilir ikon XML'i `tools/magaza_uret.py` ile (güneş ışınlı sıcak zemin + toprak tepesi).
- Mağaza görselleri `magaza/` (`tools/magaza_uret.py`): `play_ikon_512.png` (Play simgesi, tam kare), `tanitim_1024x500.png` (kapak resmi + logo).

## Sesler (hepsi CC0 — https://github.com/wyzowl/sfx-kit, OGG'ye çevrildi)
| Dosya | Kaynak ses | Kullanım |
|---|---|---|
| pump | pops/pop-large-in | her pompa |
| pop | pops/pop-large-bubble | düşman patlar |
| harpoon | swishes-and-zips/zip-out-medium | zıpkın atışı |
| deflate | shape-changes/transform-deflate | düşman söner |
| wobble | notifications/notification-failure-wobble | kaya sallanır |
| crash | impacts/impact-heavy-hard | kaya yere çarpar |
| squash | impacts/impact-medium-firm | kaya düşman ezer |
| fire | whooshes/whoosh-medium-hard | ateş püskürtme |
| ghost | appear-and-vanish/appear-dissolve | toprağa giriş |
| boom | booms-and-bass/boom-hit-strong | TNT patlar |
| fuse | time/time-countdown | TNT fitili |
| warp | bounce-spin-zoom/move-zoom-in | boru ile ışınlanma |
| gem | money/money-coin-drop | elmas |
| pickup | notifications/notification-success-sparkle | güç alma |
| treat | notifications/notification-success-ding-ding | ödül yiyecek |
| shield | impacts/impact-light-firm | kalkan / kask darbe karşılar |
| life | notifications/notification-success-flourish | +1 can |
| die | notifications/notification-failure-fall | Popeye ölür |
| clear | notifications/notification-success-fanfare | bölüm tamam |
| gameover | notifications/notification-failure-low | oyun bitti |
| victory | celebration/celebration-fireworks | 64 bölüm bitti |
| click | interface/click-button-medium | düğmeler |

## Sürümler
- v2.0.1: Play mağaza simgesi (512) ve tanıtım görseli (1024x500) `magaza/` içinde; Android ikonuna saydam yerine güneş ışınlı zemin.
- v2.0.0: Tam görsel yenileme (ortak el çizimi arcade karikatür tekniği, tek birleşik paketleme aracı `tools/hepsini_hazirla.py`):
  - Popeye kısa boylu, tombik Dig Dug (Taizo Hori) oranlarında baştan modellendi (`popeye.webp`, tek 6×4 sayfa: sağ/aşağı/yukarı yürüyüş + pompalama + 4 ölüm + 2 zafer karesi).
  - Tüm 8 düşman (mole, salamander, worm, bat, beetle, slime, crab, phantom) 2 toplu sayfadan çıkarılarak **4 yönlü** hale getirildi (`dir4`, 9×1: sağ/sol, aşağı/ön, yukarı/arka, kızgın/ateş/kazma, 2 şişme karesi). `js/enemy.js` tüm düşmanlarda `face` yönünü (ızgara ve serbest süzülme dahil) izler; yukarı/aşağı giderken yukarı/aşağı bakar.
  - Tüm 48 nesne/ödül/güç/dokunmatik düğme (`nesneler.webp` + `assets/ui/`), 8 dünya gökyüzü (`gok.webp`), 48 yeryüzü süsü (`susler.webp`), ana menü kapak resmi (`assets/ui/cover.webp`), HUD baş ikonu (`popeye_bas.webp`) ve Web/Android uygulama ikonları aynı çizim diliyle baştan üretildi; `css/style.css` sıcak mürekkep/parşömen arayüzle uyumlu hâle getirildi.
- v1.7.1: Yeni kılıklı Popeye sayfaları (3 yürüyüş + 2 pompalama) yatayda %15 genişletildi, boy aynı (`yuruyus_hazirla.py` `GENIS = 1.15`). Eski sayfalara dokunulmadı.
- v1.7.0: Pompalama yeni kılıkla, ayak pompasıyla: `popeye_pompa.webp` (yan + ön görünüş), `popeye_pompa_arka.webp` (yukarı; yere uzanan hortum `kes` ile silinir), 10'ar kare. `render.js` `PUMP_SHEET` / `PUMP_TIME`: zıpkın dışarıdayken kol yukarıda bekler, her basışta bir kez iner. Zıpkın pompanın olduğu yerden, gövdenin arkasından çıkar (`MUZZLE_CELL`). Araçta hortum halkası gibi büyük iç boşluklar silinir (`ADA_TOL`, `ADA_ALAN`).
- v1.6.9: Popeye yürüyüşleri yeni kılıkla (beyaz tulum + kask) değişti: üç yeni GIF, her birinden 12 karelik döngü (`YONLER.ilk` döngünün başladığı kare; yan GIF'teki uçan şapka en büyük parça seçimiyle düşer). Beyaz tulum arka planla aynı renk olduğu için gövde içi ada silme kapalı (`ADA_TOL = None`): kol-gövde arası ve hortum halkasında küçük beyaz boşluklar kalır. `popeye_eylem` (yana pompalama, ölüm, sevinç), can simgesi, kapak ve ikon hâlâ eski denizci kılığında.
- v1.6.8: Ön (aşağı) ve arka (yukarı) yürüyüş de kullanıcının GIF'lerinden: `popeye_on.webp` (14 kare), `popeye_arka.webp` (13 kare). `tools/yuruyus_hazirla.py` üç yönü tek tablodan (`YONLER`) üretir; kare sayısı ve duruş karesi kayıtta (`frames`, `idle`). `render.js` `WALK_SHEET` görünüşe göre sayfayı seçer; zıpkın çıkış noktası yeni pompaya göre (`MUZZLE_CELL`). Kareler GIF hızına yakın oynar (`WALK_FRAMES`: yürürken 12 kare/sn). Not: v1.6.6'da sayfalar eklenmiş ama oyuna bağlanmamıştı.
- v1.6.5: Popeye yan yürüyüşü kullanıcının GIF'inden: 14 karelik tam döngü, ayrı sayfa `popeye_yuru.webp` (7x2; `tools/yuruyus_hazirla.py`, kaynak `tools/kaynak/popeye_yuru_ham.gif`; arka plan, gölge ve pipo dumanı silinir). `popeyeFrame` yan görünüşte bu sayfayı kullanır (duruş karesi `WALK_IDLE`), sola aynalanır. Ön/arka yürüyüş eski sayfada.
- v1.6.4: Yeryüzü süsleri tek tek tutulur (`layoutDeco` / `drawDeco`, `render.decos`): altında yüzeye değen kazı olunca (`undermined`: yüzeyden inen kuyu ya da ilk sıra tüneli) çöküp kaybolur. Taban üst bandın renk dönüşü çizgisine oturur (`DECO_SINK = 0.03`). Süsün yere değen aralığı kayıtta (`_deco.bases`, `zemin_hazirla.py` `taban`); o aralıkta ot öbeği çıkmaz (`makeDirt(…, decoSpans)`). Ot: gölgeli yarı + yer gölgesi, kumsal otu palmiye dibindeki yeşile çekildi.
- v1.6.3: Test kısayolu (yalnız tarayıcı): P sonraki bölüm, O önceki bölüm (`ui.js` `input.onKey`). Duraklatma klavyede artık yalnız Esc.
- v1.6.2: Süs tabanı üst bandın tepesine alındı (`DECO_SINK = -0.06`), sarkan kenarın üstüne binmez. Kumsal toprağı eski Codex karosunun pastel/koyu tonlarına çekildi (`WORLDS.beach.strata`).
- v1.6.1: Yeryüzü süsleri (ağaç, kaya, tabela…) gökyüzü tuvalinden ayrıldı: `makeDeco` saydam katmanı toprak üst örtüsünün önüne, karakterlerin arkasına basılır (`render.deco`). Sağdaki bölüm bayrakları kaldırıldı (`flags`, `drawFlag` silindi).
- v1.6.0: Toprak, üst örtü ve tünel içi yeniden kodla (`js/cizim/toprak.js`; Codex zemin karoları kaldırıldı: bulanıklık, dikiş ve beyaz kesim izleri vardı). Ekran çözünürlüğünde boyanır: katman geçişli toprak, boya lekeleri, tortu çizgileri, kabartmalı çatlaklar, hacimli çakıllar, dünyaya özgü ayrıntılar (`SOIL`); üst örtü dünyaya göre (`TOP`/`TOP_OF`): kumsal kumu + kumul otu, sık çim + çiçek, kuru ot, kar + sarkıt, yosun + mantar, kül + kor, kristalli çim, altın çim. Gökyüzü ve süsler Codex resimlerinden kalır.
- v1.5.1: Gökyüzleri ikişer ikişer yeniden üretildi (`tools/kaynak/gok1..4_ham.png`, daha yüksek çözünürlük). Süsler ızgaraya göre değil görünür parçalara göre ayrılıyor (`tools/zemin_hazirla.py` → susler): hücre sınırını aşan süs bölünmez, komşu parça karışmaz.
- v1.5.0: Popeye resimden (kullanıcının verdiği 2 sayfa: `tools/kaynak/popeye_ham.png` yürüme sağ/aşağı/yukarı, `popeye_eylem_ham.png` pompalama / ölüm (sersem, düşme, ezilme, yanma) / sevinç; sola giderken ayna). Zıpkın pompa ağzından çıkar (`render.js` MUZZLE). Kask gücü başa kask resmi koyar. Can ikonu `assets/ui/popeye_bas.webp`. Zemin Codex resimlerinden (`tools/zemin_hazirla.py`): her dünyaya 4 toprak katmanı dokusu, çim/kar/kül şeridi, tünel içi dokusu, gökyüzü paneli (bulutlu, kod bulutları kapanır) ve 6 çeşit yeryüzü süsü. Kapak/menü sahnesi hâlâ kodla çizilir.
- v1.4.2: Alev görseli düzeltildi: kesik büyük alev yerine orta alevin tamamı kullanılıyor ve yatay çevrildi (`tools/nesne_hazirla.py`).
- v1.4.1: Oyun başlarken donma düzeltildi: HUD'daki düşman ikonu resimli köstebeği tuvale çizip `toDataURL` ile alıyordu ('tainted canvas' hatası döngüyü durduruyordu). Artık `assets/ui/dusman_<tür>.webp` dosyası kullanılıyor; **kural: resim çizilmiş tuval asla dışa aktarılmaz**, arayüz görselleri hep ayrı dosya.
- v1.4.0: Popeye dışındaki tüm görseller Codex'in ürettiği resimlerden: 8 düşman sayfası (4x3: hareket / kızgın-kazma-ateş / şişme; `tools/kaynak/<tür>_ham.png`) ve tek sayfada 48 sabit nesne + arayüz (`tools/kaynak/nesneler_ham.png`, `tools/nesne_hazirla.py` → `assets/sprites/nesneler.webp` + `assets/ui/`): kayalar, taş, elmaslar, TNT, boru, lav, alev, zıpkın ucu + hortum, ödüller, güç ikonları, joystick, pompa ve şimşek düğmesi. Resmi olmayan her şey eskisi gibi kodla çizilir. Popeye yakınken düşman kızgın karelerini kullanır.
- v1.3.0: Resimli düşman altyapısı (`js/sprites.js`, `assets/sprites/sprites.json`, `tools/gorsel_hazirla.py`): kaydı olan düşman kare sayfasından, olmayan kodla çizilir. İlk deneme: ateş püskürten düşman (salamander) Codex'in ürettiği 4x3 sayfadan (yürüme / ateş / şişme); ham dosya `tools/kaynak/salamander_ham.png`.
- v1.2.4: Geçit kuralı ilk haline döndü (yürüme / düşman: kollar toplamı 1 olunca açık; v1.2.1-1.2.2 eşiği kaldırıldı). Yalnızca zıpkın görünen boşluğa bakar (`world.lineClear`): yara yara gelip öbür tünelle birleşilen anda zıpkın aradan geçer.
- v1.2.3: Göz olarak geçiş en az 2.5 kare yol alır (`GHOST.minTravel`); ince duvarın hemen öbür yanına atlamaz. Ortaya çıkınca bekleme 0.9 → 0.3 sn, tek sönüp yanma.
- v1.2.2: Geçit kuralı tek yerde (`world.joined`): iki kazılmış kare arasında kolların toplamı ≥ 0.5 ise açık (yalnızca küçük çıkıntı kalmış). Sorgu anında bakıldığı için yarar yarmaz zıpkın atılır; hiç kazılmamış ince duvar kapalı kalır.
- v1.2.1: Görünürde delinmiş duvar artık gerçekten açık: iki kazılmış kare arasında 0.3 kare kazılınca geçit tamamen açılır (`world.digEdge`, `JOIN`); zıpkın ve düşmanlar o delikten geçer.
- v1.2.0: Görsel yenileme 2: Popeye baştan çizildi (`popeye.js` ortak parçalar: `forearm`, `legSide/legFront`, `cap`, `pipe`, `headSide/headFront`; yarık çene, soğan burun, dev ön kol, kemer, yaka şeridi). Düşmanlara ayrıntı eklendi (köstebek kürek pençe + kuyruk, semender parmak + karın çizgisi, böcek anten + çene, yarasa kanat kemiği + ayak, balçık içinde kemik, yengeç kabuk benekleri, hayalete baret). Ateş uzunluğu 3 → 2.1 kare (`FIRE.len`). İkonlar yeniden üretildi.
- v1.1.0: Görsel yenileme 1: `lib.js` içine hacim yardımcısı `vol` (dolgu + gölge + parlama + kenar). Tüm düşmanlar bununla baştan çizildi (köstebek sivri burun + kürek pençe, semender kıvrık kuyruk + alev yelesi, gergedan böceği boynuzu vb.); Popeye'ın başı ve ön kolları büyütüldü.
- v1.0.1: Toprağın içinden geçiş kolaylaştı (`GHOST` + `ENEMY_SPECS.ghost`): daha seyrek ve yavaş; gözler artık öldürmez; düşman oyuncunun en az 2.6 kare uzağındaki tünelde çıkar ve 0.9 sn yanıp sönerek bekler; bölüm başında ilk geçiş 6 sn gecikir.
- v1.0.0: İlk sürüm. 64 bölüm, 9 düşman türü, 11 güç, reklam akışları, 16 dil, kodla çizim, Android derleme altyapısı.
