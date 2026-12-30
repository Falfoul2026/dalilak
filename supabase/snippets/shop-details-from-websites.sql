-- Opening hours and a short description from the shops' own websites (tester feedback, 28 Dec 2026: «more details without having to call»).
-- Supabase → SQL Editor → paste → Run. Safe to run more than once: only EMPTY fields are filled, nothing written by Yousef or a shop is changed.
-- Read on 30 Dec 2026 on the website named above each line, and only used when its address is the one in the app. No shop was phoned.
-- Hours left out because the website contradicts itself: Slagerij Aman, Coiffure Omar. El Attari closes 13–14 in winter and 14–15 in summer
-- on Fridays: 13–15 is written, so nobody finds it closed. Days the website does not list count as closed.
with d(id, name, phone, hours, description) as (values
  -- greatmarket.be
  (4, 'Great Market', null, '{"mon":[["08:30","20:00"]],"tue":[["08:30","20:00"]],"wed":[["08:30","20:00"]],"thu":[["08:30","20:00"]],"fri":[["08:30","20:00"]],"sat":[["08:30","20:00"]],"sun":[["08:30","19:00"]]}',
   '{"ar": "خضار وفواكه، ملحمة حلال، حلويات شرقية وأكل جاهز. في مكان تاكل فيه، وطلب أونلاين واستلام من المحل.", "fr": "Fruits et légumes, boucherie halal, pâtisseries orientales et traiteur. Espace pour manger sur place, Click & Collect.", "nl": "Groenten en fruit, halal slagerij, oosters gebak en traiteur. Eethoek in de winkel, Click & Collect.", "en": "Fruit and vegetables, halal butcher, oriental pastries and prepared food. Eat-in corner, Click & Collect."}'),
  -- littlebeirut.be
  (9, 'Little Beirut', null, '{"tue":[["12:00","15:00"],["18:00","22:00"]],"wed":[["12:00","15:00"],["18:00","22:00"]],"thu":[["12:00","15:00"],["18:00","22:00"]],"fri":[["12:00","15:00"],["18:00","22:00"]],"sat":[["12:00","22:00"]],"sun":[["12:00","21:00"]]}',
   '{"ar": "مازة لبنانية للمشاركة، مع خيارات نباتية. الحجز أونلاين أو بالتلفون.", "fr": "Mezze libanais à partager, avec options végétariennes et véganes. Réservation en ligne ou par téléphone.", "nl": "Libanese mezze om te delen, ook vegetarisch en vegan. Reserveren online of per telefoon.", "en": "Lebanese mezze to share, with vegetarian and vegan options. Book online or by phone."}'),
  -- libanezza.be
  (10, 'Libanezza', null, '{"mon":[["17:00","21:30"]],"wed":[["17:00","21:30"]],"thu":[["17:00","21:30"]],"fri":[["17:00","21:30"]],"sat":[["17:00","21:30"]],"sun":[["17:00","21:30"]]}',
   '{"ar": "أكل لبناني ومشاوي، مع خيارات نباتية وبدون غلوتين أو لاكتوز. في حجز أونلاين.", "fr": "Cuisine libanaise et grillades, options végétariennes, sans gluten ou sans lactose. Réservation en ligne.", "nl": "Libanese keuken en BBQ, ook vegetarisch, glutenvrij of lactosevrij. Online reserveren.", "en": "Lebanese food and grills, with vegetarian, gluten-free and lactose-free options. Online booking."}'),
  -- lazeez.eu
  (11, 'Lazeez', '0470 93 87 36', '{"mon":[["12:00","15:00"],["18:00","22:00"]],"tue":[["12:00","15:00"],["18:00","22:00"]],"thu":[["12:00","15:00"],["18:00","22:00"]],"fri":[["12:00","15:00"],["18:00","22:30"]],"sat":[["12:00","15:00"],["18:00","22:30"]],"sun":[["12:00","15:00"],["18:00","22:00"]]}',
   '{"ar": "أكل لبناني وفلسطيني: كفتة بالطحينة، فتوش، فول، كبة. في تراس، وكل الأطباق سفري كمان. الحجز أونلاين.", "fr": "Cuisine libanaise et palestinienne : kefta bel tahineh, fattouch, foul, kebbé. Terrasse, tout est à emporter. Réservation en ligne.", "nl": "Libanese en Palestijnse keuken: kefta met tahin, fattoush, foul, kebbe. Terras, alles ook om mee te nemen. Online reserveren.", "en": "Lebanese and Palestinian food: kefta with tahini, fattoush, foul, kibbeh. Terrace, everything to take away. Online booking."}'),
  -- karimsmaakwinkel.be
  (12, 'Karim Supermarkt', null, '{"tue":[["09:00","20:00"]],"wed":[["09:00","20:00"]],"thu":[["09:00","20:00"]],"fri":[["09:00","12:00"],["14:00","20:00"]],"sat":[["09:00","20:00"]],"sun":[["09:00","20:00"]]}',
   '{"ar": "لحم بقر حلال من 9 سلالات، لحم معتّق، مرتديلا بيتية وأكل مغربي وبلجيكي جاهز كل يوم.", "fr": "Bœuf halal de neuf races, viande maturée, charcuterie maison et plats marocains et belges préparés chaque jour.", "nl": "Halal rundvlees van negen rassen, dry-aged, huisgemaakte charcuterie en dagelijks verse Marokkaanse en Belgische gerechten.", "en": "Halal beef from nine breeds, dry-aged meat, home-made cold cuts and fresh Moroccan and Belgian dishes daily."}'),
  -- tarboush.be
  (14, 'Tarboush Catering', null, '{}',
   '{"ar": "أكل لبناني وسوري للمناسبات: حمص، مشاوي، سمك وبقلاوة. توصيل مجاني للطلبات من 200 يورو.", "fr": "Traiteur libanais et syrien : houmous, grillades, poisson, baklava. Livraison gratuite dès 200 €.", "nl": "Libanese en Syrische catering: hummus, grill, vis, baklava. Gratis levering vanaf € 200.", "en": "Lebanese and Syrian catering: hummus, grills, seafood, baklava. Free delivery from €200."}'),
  -- mezzeway.com
  (15, 'Mezzeway', null, '{"mon":[["11:00","20:00"]],"tue":[["11:00","20:00"]],"wed":[["11:00","20:00"]],"thu":[["11:00","20:00"]],"fri":[["11:00","22:00"]],"sat":[["11:00","22:00"]],"sun":[["11:00","20:00"]]}',
   '{"ar": "أكل سوري ولبناني، حلال 100%: مازة بيتية، فتة، فلافل، شاورما، مقلوبة. قعدة بالغاليري، وسفري.", "fr": "Cuisine syrienne et libanaise 100 % halal : mezze maison, fatteh, falafel, shawarma. Tables dans la galerie, à emporter.", "nl": "Syrische en Libanese keuken, 100% halal: mezze, fatteh, falafel, shoarma. Tafels in de galerij, ook om mee te nemen.", "en": "Syrian and Lebanese food, 100% halal: home-made mezze, fatteh, falafel, shawarma. Tables in the gallery, takeaway."}'),
  -- yallayalla.be
  (16, 'Yalla Yalla', null, '{"mon":[["18:00","22:00"]],"tue":[["18:00","22:00"]],"wed":[["18:00","22:00"]],"thu":[["18:00","22:00"]],"fri":[["18:00","22:00"]],"sat":[["18:00","22:00"]],"sun":[["18:00","22:00"]]}',
   '{"ar": "مازة لبنانية وفلافل. في حجز أونلاين وطلب سفري. موقف سيارات (بمصاري) بـ Krugerstraat.", "fr": "Mezze libanais et falafel. Réservation en ligne et plats à emporter. Parking payant Krugerstraat.", "nl": "Libanese mezze en falafel. Online reserveren en afhalen. Betalend parkeren in de Krugerstraat.", "en": "Lebanese mezze and falafel. Online booking and takeaway. Paid parking in Krugerstraat."}'),
  -- myfalafel.be
  (18, 'My Falafel', null, '{"tue":[["11:00","15:00"],["17:30","23:00"]],"wed":[["11:00","15:00"],["17:30","23:00"]],"thu":[["11:00","15:00"],["17:30","23:00"]],"fri":[["11:00","23:00"]],"sat":[["12:00","23:00"]],"sun":[["12:00","22:00"]]}',
   '{"ar": "أكل شارع فلسطيني: مشاوي، شاورما، فلافل، كبة، سلطات. في تراس وحجز أونلاين، وتوصيل 1 يورو للكيلومتر.", "fr": "Street food palestinienne : grillades, shawarma, falafel, kebbé. Terrasse, réservation en ligne, livraison à 1 €/km.", "nl": "Palestijns streetfood: grill, shoarma, falafel, kebbe. Terras, online reserveren, levering aan € 1/km.", "en": "Palestinian street food: grills, shawarma, falafel, kibbeh. Terrace, online booking, delivery at €1/km."}'),
  -- chezyara.eatbu.com
  (19, 'Chez Yara (Îlot Saint Michel)', null, '{"tue":[["11:30","14:30"],["18:00","21:00"]],"wed":[["11:30","14:30"],["18:00","21:00"]],"thu":[["11:30","14:30"],["18:00","21:00"]],"fri":[["11:30","14:30"],["18:00","21:00"]],"sat":[["11:30","14:30"],["18:00","21:00"]]}',
   '{"ar": "أكل سوري تقليدي. في قعدة برّا، وسفري وتوصيل. الحجز أونلاين أو بالتلفون.", "fr": "Cuisine syrienne traditionnelle. Tables dehors, à emporter et livraison. Réservation en ligne ou par téléphone.", "nl": "Traditionele Syrische keuken. Tafels buiten, afhalen en levering. Reserveren online of per telefoon.", "en": "Traditional Syrian food. Outdoor tables, takeaway and delivery. Book online or by phone."}'),
  -- damascus-restaurant.be
  (22, 'Damascus Restaurant', null, '{"mon":[["12:00","23:00"]],"tue":[["12:00","23:00"]],"thu":[["12:00","23:00"]],"fri":[["12:00","23:00"]],"sat":[["12:00","23:00"]],"sun":[["12:00","23:00"]]}',
   '{"ar": "أكل سوري ولبناني: حمص، متبل، تبولة، فلافل، شيش طاووق، كفتة وشقف غنم. في حجز أونلاين.", "fr": "Cuisine syrienne et libanaise : houmous, moutabal, taboulé, falafel, chiche taouk, kafta. Réservation en ligne.", "nl": "Syrische en Libanese keuken: hummus, moutabal, tabouleh, falafel, shish taouk, kafta. Online reserveren.", "en": "Syrian and Lebanese food: hummus, moutabal, tabbouleh, falafel, shish taouk, kafta. Online booking."}'),
  -- lephenicienliege.be
  (23, 'Le Phénicien', null, '{"tue":[["18:30","23:00"]],"wed":[["18:30","23:00"]],"thu":[["12:00","14:30"],["18:30","23:00"]],"fri":[["12:00","14:30"],["18:30","23:30"]],"sat":[["12:00","14:30"],["18:30","23:30"]],"sun":[["12:00","14:30"],["18:30","23:30"]]}',
   '{"ar": "أكل لبناني، كسكس ومشاوي، وأطباق نباتية. في تراس، وكل الأطباق سفري بالتلفون.", "fr": "Cuisine libanaise, couscous et grillades, plats végétariens. Terrasse, tous les plats à emporter sur commande par téléphone.", "nl": "Libanese keuken, couscous en grill, vegetarische gerechten. Terras, alles om mee te nemen na telefonische bestelling.", "en": "Lebanese food, couscous and grills, vegetarian dishes. Terrace, all dishes to take away, order by phone."}'),
  -- boucheriealbaraka.com
  (27, 'Boucherie al Baraka', null, '{}',
   '{"ar": "لحم طازة حلال 100%: بقر، عجل، غنم، دجاج، ولحم متبّل. طلب أونلاين وتوصيل ببلجيكا، مجاني من 125 يورو.", "fr": "Viande fraîche 100 % halal : bœuf, veau, agneau, poulet, marinades. Commande en ligne, livraison en Belgique, gratuite dès 125 €.", "nl": "Vers vlees, 100% halal: rund, kalf, lam, kip, marinades. Online bestellen, levering in België, gratis vanaf € 125.", "en": "Fresh meat, 100% halal: beef, veal, lamb, chicken, marinades. Order online, delivery in Belgium, free from €125."}'),
  -- maisonhimi.com
  (30, 'Maison Himi', null, '{"tue":[["09:00","19:00"]],"wed":[["09:00","19:00"]],"thu":[["09:00","19:00"]],"fri":[["08:30","19:00"]],"sat":[["08:30","19:00"]],"sun":[["09:00","19:00"]]}',
   '{"ar": "ملحمة حلال: واغيو، لحم غاليسيا، لحم معتّق. طلب أونلاين واستلام من المحل، وتوصيل ببروكسل.", "fr": "Boucherie halal : wagyu, bœuf de Galice, viandes maturées, charcuterie. Commande en ligne, retrait au magasin, livraison à Bruxelles.", "nl": "Halal slagerij: wagyu, Galicisch rund, gerijpt vlees, charcuterie. Online bestellen, afhalen in de winkel, levering in Brussel.", "en": "Halal butcher: wagyu, Galician beef, matured cuts, cold cuts. Order online, collect in store, delivery in Brussels."}'),
  -- zaytounacuisine.be
  (33, 'Zaytouna', null, '{"mon":[["11:00","20:00"]],"tue":[["11:00","20:00"]],"wed":[["11:00","20:00"]],"thu":[["11:00","20:00"]],"fri":[["11:00","20:00"]],"sat":[["11:00","20:00"]]}',
   '{"ar": "مازة وسندويشات لبنانية، أغلبها نباتي.", "fr": "Mezze et sandwichs libanais, surtout végétariens et véganes.", "nl": "Libanese mezze en broodjes, vooral vegetarisch en vegan.", "en": "Lebanese mezze and sandwiches, mostly vegetarian and vegan."}'),
  -- auxsaveursdedamas.com
  (35, 'Aux Saveurs de Damas', null, '{"tue":[["11:30","15:00"],["17:00","22:00"]],"wed":[["11:30","15:00"],["17:00","22:00"]],"thu":[["11:30","15:00"],["17:00","22:00"]],"fri":[["11:30","22:00"]],"sat":[["11:30","22:00"]],"sun":[["11:30","15:00"]]}',
   '{"ar": "أكل شامي: صحون، سندويشات، مازة سخنة وباردة، وحلويات. في حجز أونلاين.", "fr": "Cuisine levantine artisanale : assiettes, sandwichs, mezzés chauds et froids, desserts. Réservation en ligne.", "nl": "Ambachtelijke Levantijnse keuken: schotels, broodjes, warme en koude mezze, desserts. Online reserveren.", "en": "Home-style Levantine food: plates, sandwiches, hot and cold mezze, desserts. Online booking."}'),
  -- sofraliege.be
  (36, 'Les méchouis de chez Hamada', null, '{"mon":[["12:00","22:00"]],"wed":[["12:00","22:00"]],"thu":[["12:00","22:00"]],"fri":[["12:00","22:00"]],"sat":[["12:00","22:00"]],"sun":[["12:00","22:00"]]}',
   '{"ar": "بوفيه مفتوح سوري ولبناني ومغربي ومصري، كل اللحوم حلال. سفري، والحجز أونلاين أو بالتلفون.", "fr": "Buffet à volonté syrien, libanais, marocain et égyptien, viandes halal. À emporter. Réservation en ligne ou par téléphone.", "nl": "All-you-can-eatbuffet: Syrisch, Libanees, Marokkaans, Egyptisch, halal vlees. Ook afhalen. Reserveren online of per telefoon.", "en": "All-you-can-eat buffet: Syrian, Lebanese, Moroccan and Egyptian, halal meat. Takeaway. Book online or by phone."}'),
  -- maisondelarz.com
  (40, 'Maison de l’arz', null, '{}',
   '{"ar": "أكل لبناني بديكور مستوحى من بيروت. في حجز أونلاين.", "fr": "Cuisine libanaise dans un décor inspiré de Beyrouth. Réservation en ligne.", "nl": "Libanese keuken in een decor geïnspireerd op Beiroet. Online reserveren.", "en": "Lebanese food in a setting inspired by Beirut. Online booking."}'),
  -- elattari.be
  (45, 'Beenhouwerij El Attari', null, '{"mon":[["09:00","20:00"]],"tue":[["09:00","20:00"]],"thu":[["09:00","20:00"]],"fri":[["09:00","13:00"],["15:00","20:00"]],"sat":[["09:00","20:00"]],"sun":[["09:00","20:00"]]}',
   '{"ar": "لحم طازة حلال 100%: بقر، عجل، غنم، ماعز ودجاج، ومرتديلا بيتية. طلب أونلاين، استلام أو توصيل بالمنطقة.", "fr": "Viande fraîche 100 % halal : bœuf, veau, agneau, chèvre, volaille, charcuterie maison. Commande en ligne, retrait ou livraison.", "nl": "Vers vlees, 100% halal: rund, kalf, lam, geit, gevogelte, eigen charcuterie. Online bestellen, afhalen of levering in de regio.", "en": "Fresh meat, 100% halal: beef, veal, lamb, goat, poultry, home-made cold cuts. Order online, collect or local delivery."}'),
  -- diwanbeirut.be
  (48, 'Diwan beirut', null, '{"mon":[["12:00","21:30"]],"tue":[["12:00","21:30"]],"wed":[["12:00","21:30"]],"thu":[["12:00","21:30"]],"fri":[["12:00","21:30"]],"sat":[["12:00","21:30"]],"sun":[["12:00","21:30"]]}',
   '{"ar": "أكل لبناني: سلطات، سندويشات، أطباق رئيسية وطبق اليوم. في خيارات نباتية.", "fr": "Cuisine libanaise : salades, sandwichs, plats et plat du jour. Options végétariennes et véganes.", "nl": "Libanese keuken: salades, broodjes, hoofdgerechten en dagschotel. Ook vegetarisch en vegan.", "en": "Lebanese food: salads, sandwiches, mains and a daily dish. Vegetarian and vegan options."}'),
  -- lepouletmarket.be
  (50, 'Le Poulet Market', null, '{"mon":[["08:00","20:00"]],"tue":[["08:00","20:00"]],"wed":[["08:00","20:00"]],"thu":[["08:00","20:00"]],"fri":[["08:00","20:00"]],"sat":[["09:00","20:00"]],"sun":[["09:00","20:00"]]}',
   '{"ar": "ملحمة حلال: دجاج، بقر وغنم، وخضار وبقالة ومنتجات مغربية. طلب أونلاين واستلام من المحل.", "fr": "Boucherie halal (volaille, bœuf, agneau), fruits et légumes, épicerie, spécialités marocaines. Click & Collect.", "nl": "Halal slagerij (gevogelte, rund, lam), groenten en fruit, kruidenierswaren, Marokkaanse specialiteiten. Click & Collect.", "en": "Halal butcher (poultry, beef, lamb), fruit and vegetables, groceries, Moroccan specialities. Click & Collect."}'),
  -- boucherie-alitihad.be
  (54, 'Boucherie Al Itihad', null, '{"mon":[["09:00","19:00"]],"tue":[["09:00","19:00"]],"wed":[["09:00","19:00"]],"thu":[["09:00","19:00"]],"fri":[["09:00","19:00"]],"sat":[["09:00","19:00"]],"sun":[["09:00","19:00"]]}',
   '{"ar": "لحم حلال: بقر، غنم، عجل ودجاج، ومرتديلا وبهارات. طلب أونلاين، استلام أو توصيل بمقاطعة لييج.", "fr": "Viande halal : bœuf, agneau, veau, poulet, charcuterie, épices. Commande en ligne, retrait ou livraison en province de Liège.", "nl": "Halal vlees: rund, lam, kalf, kip, charcuterie, kruiden. Online bestellen, afhalen of levering in de provincie Luik.", "en": "Halal meat: beef, lamb, veal, chicken, cold cuts, spices. Order online, collect or delivery in Liège province."}'),
  -- slagerij-aman.be
  (60, 'Slagerij Aman', null, '{}',
   '{"ar": "لحم حلال، مرتديلا، دجاج مشوي وأكل جاهز بيتي، ومنتجات مغربية.", "fr": "Viande halal, charcuterie, poulet rôti, plats maison et produits marocains.", "nl": "Halal vlees, charcuterie, gebraden kip, huisbereide gerechten en Marokkaanse producten.", "en": "Halal meat, cold cuts, roast chicken, home-made dishes and Moroccan products."}'),
  -- boucherielaperehalal.eatbu.com
  (62, 'Boucherie Lapere', null, '{"mon":[["08:00","19:00"]],"tue":[["08:00","19:00"]],"wed":[["08:00","19:00"]],"fri":[["08:00","19:00"]],"sat":[["08:00","19:00"]],"sun":[["08:00","19:00"]]}',
   '{"ar": "ملحمة حلال، مع أكل سفري وتوصيل.", "fr": "Boucherie halal, avec plats à emporter et livraison.", "nl": "Halal slagerij, met afhaalgerechten en levering.", "en": "Halal butcher, with takeaway food and delivery."}'),
  -- slagerijsouss.com
  (65, 'slagerij Souss', null, '{}',
   '{"ar": "لحم حلال: مفروم، مرقاز، غنم، بقر، عجل، دجاج ولحم متبّل. طلب أونلاين، استلام أو توصيل بأنتويرب.", "fr": "Viande halal : haché, merguez, agneau, bœuf, veau, poulet, marinades. Commande en ligne, retrait ou livraison à Anvers.", "nl": "Halal vlees: gehakt, merguez, lam, rund, kalf, kip, gemarineerd. Online bestellen, afhalen of levering in Antwerpen.", "en": "Halal meat: mince, merguez, lamb, beef, veal, chicken, marinades. Order online, collect or delivery in Antwerp."}'),
  -- samirmarkt.be
  (77, 'Samir Markt Borgerhout', null, '{"mon":[["09:00","20:00"]],"tue":[["09:00","20:00"]],"wed":[["09:00","20:00"]],"thu":[["09:00","20:00"]],"fri":[["09:00","20:00"]],"sat":[["09:00","20:00"]],"sun":[["09:00","20:00"]]}',
   '{"ar": "خضار وفواكه، ملحمة حلال، زيتون، بهارات، خبز وحلويات. فاتح كل يوم، والأربعاء كمان.", "fr": "Fruits et légumes, boucherie halal, olives, épices, pain et pâtisseries. Ouvert tous les jours.", "nl": "Groenten en fruit, halal slager, olijven, kruiden, brood en gebak. Elke dag open, ook woensdag.", "en": "Fruit and vegetables, halal butcher, olives, spices, bread and pastries. Open every day."}'),
  -- latakiano.be
  (90, 'Latakiano', null, '{}',
   '{"ar": "حلاق رجال وأولاد: فيد ولحية. فيك تجي بدون موعد أو تحجز أونلاين.", "fr": "Barbier hommes et enfants : dégradés, barbe. Avec ou sans rendez-vous.", "nl": "Barbier voor mannen en kinderen: fades, baard. Met of zonder afspraak.", "en": "Barber for men and kids: fades, beard trims. Walk in or book online."}'),
  -- caftanfactory.com
  (91, 'Caftan Factory', null, '{"mon":[["10:00","20:00"]],"tue":[["10:00","20:00"]],"wed":[["10:00","20:00"]],"thu":[["10:00","20:00"]],"fri":[["10:00","20:00"]],"sat":[["10:00","20:00"]],"sun":[["10:00","20:00"]]}',
   '{"ar": "قفاطين مغربية، تكاشط، جلابيات، عبايات وإكسسوارات للنساء والرجال والأولاد. في شراء أونلاين.", "fr": "Caftans marocains, takchitas, djellabas, abayas et accessoires pour femmes, hommes et enfants. Vente en ligne.", "nl": "Marokkaanse kaftans, takchita’s, djellaba’s, abaya’s en accessoires voor vrouwen, mannen en kinderen. Ook online.", "en": "Moroccan caftans, takchitas, djellabas, abayas and accessories for women, men and kids. Also online."}'),
  -- rosededamas.be
  (93, 'Rose de Damas - Pâtisseries', null, '{"mon":[["11:00","20:00"]],"tue":[["11:00","20:00"]],"wed":[["11:00","20:00"]],"thu":[["11:00","20:00"]],"fri":[["11:00","20:00"]],"sat":[["11:00","21:00"]],"sun":[["12:00","20:00"]]}',
   '{"ar": "حلويات شرقية: مورقة، راحة وغريبة، وشاي. شراء أونلاين، والتوصيل ببلجيكا مجاني فوق 30 يورو.", "fr": "Pâtisseries orientales : feuilletés, loukoums, sablés, et thés. E-shop, livraison gratuite en Belgique dès 30 €.", "nl": "Oosters gebak: bladerdeeg, loukoum, zandkoekjes, en thee. Webshop, gratis levering in België vanaf € 30.", "en": "Oriental pastries: baklava-style, Turkish delight, shortbread, and teas. Online shop, free delivery in Belgium over €30."}'),
  -- taybasweets.be
  (97, 'Tayba sweet', null, '{}',
   '{"ar": "حلويات شرقية: بقلاوة بالفستق، مبرومة، غريبة. ضيافة للمناسبات وعلب هدايا.", "fr": "Pâtisseries orientales : baklawa pistache, mabrouma, ghoryba. Événements et cadeaux.", "nl": "Oosters gebak: pistache-baklawa, mabrouma, ghoryba. Evenementen en geschenken.", "en": "Oriental sweets: pistachio baklawa, mabrouma, ghoryba. Events and gifts."}'),
  -- coiffureomar.be
  (106, 'COIFFURE OMAR', null, '{}',
   '{"ar": "حلاق رجال وأولاد، وحلاقة لحية تقليدية. بدون موعد.", "fr": "Coiffeur hommes et enfants, rasage traditionnel. Sans rendez-vous.", "nl": "Kapper voor mannen en kinderen, traditioneel scheren. Zonder afspraak.", "en": "Barber for men and children, traditional shaving. No appointment needed."}'),
  -- alwaseet.be
  (109, 'Al Waseet Travel Belgium', null, '{}',
   '{"ar": "عمرة وحج، تذاكر طيران وفنادق. فيك تطلب الحجز أونلاين وبيرجعولك خلال 24 ساعة.", "fr": "Omra et Hajj, billets d’avion et hôtels. Demande de réservation en ligne, réponse sous 24 h.", "nl": "Omra en hadj, vliegtickets en hotels. Online aanvragen, antwoord binnen 24 uur.", "en": "Umrah and Hajj, flights and hotels. Request a booking online, answer within 24 hours."}'),
  -- medinatravel.be
  (118, 'Medina Travel', null, '{}',
   '{"ar": "عمرة وحج، مساعدة بالفيزا، وتذاكر طيران وباخرة وباص.", "fr": "Omra et Hajj, aide pour le visa, billets d’avion, ferry et bus.", "nl": "Omra en hadj, hulp met visum, tickets voor vliegtuig, ferry en bus.", "en": "Umrah and Hajj, visa help, plane, ferry and bus tickets."}'),
  -- taybatravel.be
  (131, 'Tayba Travel', null, '{}',
   '{"ar": "عمرة وحج، فيزا، وفنادق قريبة من الحرم. في حجز أونلاين.", "fr": "Omra et Hajj, visa, hôtels proches du Haram. Réservation en ligne.", "nl": "Omra en hadj, visum, hotels dicht bij de Haram. Online boeken.", "en": "Umrah and Hajj, visa, hotels near the Haram. Online booking."}'),
  -- gazelletravel.be
  (133, 'Gazelle International', null, '{}',
   '{"ar": "رحلات على ذوقك، خصوصاً للشرق الأوسط وأفريقيا: طيران، إقامة ومرشدين محليين.", "fr": "Voyages sur mesure, surtout au Moyen-Orient et en Afrique : vols, hébergement, guides locaux.", "nl": "Reizen op maat, vooral naar het Midden-Oosten en Afrika: vluchten, verblijf, lokale gidsen.", "en": "Tailor-made trips, mostly to the Middle East and Africa: flights, stays, local guides."}'),
  -- sweet-sultan-showcase.lovable.app
  (173, 'SWEETS ALSULTAN', null, '{"tue":[["11:00","20:00"]],"wed":[["11:00","20:00"]],"thu":[["11:00","20:00"]],"fri":[["11:00","20:00"]],"sat":[["11:00","20:00"]],"sun":[["11:00","20:00"]]}',
   '{"ar": "بقلاوة، كنافة بالجبنة، لقيمات، معمول وكعك بتمر، حلال 100%. كاتو للمناسبات وعلب هدايا حسب الطلب.", "fr": "Baklava, kunafa au fromage, luqaimat, maamoul, 100 % halal. Gâteaux et coffrets cadeaux sur commande.", "nl": "Baklava, kunafa met kaas, luqaimat, maamoul, 100% halal. Taarten en geschenkdozen op bestelling.", "en": "Baklava, cheese kunafa, luqaimat, maamoul, 100% halal. Cakes and gift boxes to order."}'),
  -- sunay.be
  (183, 'Sunay Boutique', '0489 77 71 24', '{}',
   '{"ar": "ملابس، مجوهرات، أحجار طبيعية، بخور، كتب وسجاد كليم. شراء أونلاين مع توصيل، أو استلام من المحل.", "fr": "Vêtements, bijoux, pierres naturelles, encens, livres et kilims. Vente en ligne, livraison ou retrait en boutique.", "nl": "Kleding, juwelen, natuurstenen, wierook, boeken en kelims. Online kopen, levering of afhalen in de winkel.", "en": "Clothes, jewellery, natural stones, incense, books and kilims. Buy online, delivery or store pickup."}')
), up as (
  update public.listings l set
    phone = coalesce(nullif(l.phone, ''), d.phone),
    hours = case when l.hours = '{}'::jsonb then d.hours::jsonb else l.hours end,
    description = case when coalesce(l.description, '{}'::jsonb) = '{}'::jsonb then d.description::jsonb else l.description end
  from d
  where l.id = d.id and l.name = d.name
    and ((l.phone is null and d.phone is not null) or (l.hours = '{}'::jsonb and d.hours <> '{}')
         or coalesce(l.description, '{}'::jsonb) = '{}'::jsonb)
  returning l.id
)
select count(*) as shops_updated from up;
