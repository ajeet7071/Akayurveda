import type { BlogPost, Herb, Product, ReviewRecord } from '../types';

export const BRAND_INFO = {
  nameEn: 'AK Ayurveda',
  nameHi: 'ए के आयुर्वेदा',
  logoUrl: '/assets/aistudio/IMG-20260913-WA0033_1__44bea22b.jpg',
  heroImageUrl: '/src/assets/images/hero_chyawanprash_showcase_1795942025833.jpg',
  herbsEditorialUrl: '/src/assets/images/herbs_apothecary_editorial_1795942029552.jpg',
  addressEn: 'Behind Circuit House, Ward Number 2, Subash Chowk, Naya Bass, Churu, Rajasthan - 331001',
  addressHi: 'सर्किट हाउस के पीछे, वार्ड नंबर 2, सुभाष चौक, नया बास, चुरू, राजस्थान - 331001',
  phone: '+91 96725 32191',
  phoneRaw: '919672532191',
  hoursEn: '10:00 AM – 10:00 PM (Daily)',
  hoursHi: 'सुबह 10:00 बजे – रात 10:00 बजे (प्रतिदिन)',
  email: 'care@akayurvedachuru.in',
  freeShippingThreshold: 599,
};

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'ak-royal-chyawanprash-1kg',
    nameEn: 'AK Ayurveda Chyawanprash (52 Herbs)',
    nameHi: '52 जड़ी-बूटियों वाला ए के आयुर्वेदा च्यवनप्राश',
    category: 'chyawanprash',
    price: 950,
    mrp: 1150,
    weight: '1 kg Glass Jar',
    stock: 84,
    featured: true,
    active: true,
    descriptionEn:
      'Slow-simmered in brass vessels at our Churu apothecary using 52 classical herbs, fresh hand-pounded winter Amla, pure Bilona cow ghee, Kashmiri saffron, and raw forest honey.',
    descriptionHi:
      'चूरू की हमारी पारंपरिक औषधशाला में 52 शुद्ध जड़ी-बूटियों, ताजे हरे आँवले, शुद्ध बिलोना गाय के घी, कश्मीरी केसर और जंगली शहद से धीमी आँच पर तैयार ए के आयुर्वेदा च्यवनप्राश।',
    imageUrl: '/src/assets/images/product_chyawanprash_jar_1795942026371.jpg',
    highlightsEn: [
      '52 Classical Ashtavarga & Dashamoola Herbs',
      '100% Fresh Vitamin-C Rich Amla Pulp (Zero Preservatives)',
      'Pure Desi Bilona Cow Ghee & Kashmiri Mongra Kesar',
      'Lab-Tested Small Batches Crafted in Churu, Rajasthan',
    ],
    highlightsHi: [
      '52 प्रामाणिक अष्टवर्ग एवं दशमूल जड़ी-बूटियों का संगम',
      'ताजे हरे आँवले का गूदा — कोई केमिकल या प्रिजर्वेटिव नहीं',
      'शुद्ध देसी बिलोना गाय का घी और असली कश्मीरी केसर',
      'चूरू (राजस्थान) में छोटे-छोटे ताजे बैच में निर्मित',
    ],
    dosageEn: '1–2 teaspoons daily with warm milk or lukewarm water, morning or night.',
    dosageHi: 'प्रतिदिन सुबह या रात को गुनगुने दूध या पानी के साथ 1–2 चम्मच।',
  },
  {
    id: 'ak-royal-chyawanprash-500g',
    nameEn: 'AK Ayurveda Chyawanprash — Starter Jar',
    nameHi: 'ए के आयुर्वेदा च्यवनप्राश — 500 ग्राम पैक',
    category: 'chyawanprash',
    price: 599,
    mrp: 699,
    weight: '500 g Glass Jar',
    stock: 112,
    featured: true,
    active: true,
    descriptionEn:
      'Our flagship 52-herb AK Ayurveda Chyawanprash in a convenient 500g amber glass jar—ideal for first-time families or seasonal travel.',
    descriptionHi:
      'हमारा प्रसिद्ध 52 जड़ी-बूटियों वाला ए के आयुर्वेदा च्यवनप्राश सुविधाजनक 500 ग्राम काँच के जार में — पहली बार आजमाने वालों के लिए उत्तम।',
    imageUrl: '/src/assets/images/hero_chyawanprash_showcase_1795942025833.jpg',
    dosageEn: '1 teaspoon twice daily with warm milk.',
    dosageHi: 'गुनगुने दूध के साथ दिन में दो बार 1-1 चम्मच।',
  },
  {
    id: 'ak-sugarfree-chyawanprash-1kg',
    nameEn: 'AK Madhushunya Sugar-Free Chyawanprash',
    nameHi: 'ए के मधुशून्य शुगर-फ्री च्यवनप्राश',
    category: 'chyawanprash',
    price: 769,
    mrp: 920,
    weight: '1 kg Glass Jar',
    stock: 46,
    featured: true,
    active: true,
    descriptionEn:
      'Specially crafted without refined sugar for diabetic-conscious adults and seniors, enriched with Jamun seed extract, Giloy, and pure Amla.',
    descriptionHi:
      'मधुमेह और स्वास्थ्य के प्रति सजग बड़ों के लिए बिना चीनी का विशेष च्यवनप्राश — जामुन बीज, गिलोय और ताजे आँवले से भरपूर।',
    imageUrl: '/src/assets/images/product_chyawanprash_jar_1795942026371.jpg',
    dosageEn: '1 teaspoon morning & evening with lukewarm water.',
    dosageHi: 'सुबह और शाम गुनगुने पानी के साथ 1 चम्मच।',
  },
  {
    id: 'ak-ashwagandha-churna-250g',
    nameEn: 'AK Nagori Ashwagandha Rasayan Churna',
    nameHi: 'ए के नागौरी अश्वगंधा रसायन चूर्ण',
    category: 'churna',
    price: 295,
    mrp: 360,
    weight: '250 g Stone-Ground',
    stock: 65,
    featured: false,
    active: true,
    descriptionEn:
      'Shade-dried Rajasthani Nagori Ashwagandha root powder for calm sleep, natural stamina, and daily stress resilience.',
    descriptionHi:
      'राजस्थान की प्रसिद्ध नागौरी अश्वगंधा जड़ का बारीक चूर्ण — गहरी नींद, शारीरिक शक्ति और तनाव मुक्ति के लिए।',
    imageUrl: '/src/assets/images/product_ashwagandha_powder_1795942027536.jpg',
    dosageEn: 'Half teaspoon with warm milk before bedtime.',
    dosageHi: 'सोने से पहले गुनगुने दूध के साथ आधा चम्मच।',
  },
  {
    id: 'ak-giloy-tulsi-ras-500ml',
    nameEn: 'AK Giloy & Panch-Tulsi Immunity Elixir',
    nameHi: 'ए के गिलोय एवं पंच-तुलसी इम्युनिटी रस',
    category: 'elixir',
    price: 340,
    mrp: 420,
    weight: '500 ml Amber Bottle',
    stock: 52,
    featured: false,
    active: true,
    descriptionEn:
      'Cold-extracted Neem-Giloy stem juice blended with five sacred varieties of Tulsi for seasonal respiratory defense and metabolic clarity.',
    descriptionHi:
      'नीम-गिलोय और पाँच प्रकार की शुद्ध तुलसी का ताजा अर्क — मौसमी बुखार, खाँसी और रोग प्रतिरोधक क्षमता के लिए।',
    imageUrl: '/src/assets/images/product_giloy_tulsi_elixir_1795942028112.jpg',
    dosageEn: '20 ml diluted in equal lukewarm water on an empty stomach.',
    dosageHi: 'सुबह खाली पेट 20 मिली रस बराबर गुनगुने पानी में मिलाकर लें।',
  },
  {
    id: 'ak-triphala-shuddhi-250g',
    nameEn: 'AK Triphala Shuddhi Churna',
    nameHi: 'ए के त्रिफला शुद्धि चूर्ण',
    category: 'churna',
    price: 225,
    mrp: 280,
    weight: '250 g Apothecary Jar',
    stock: 90,
    featured: false,
    active: true,
    descriptionEn:
      'Classical 1:2:3 ratio of Haritaki, Bibhitaki, and Amalaki for gentle gut cleansing, healthy digestion, and clearer eyesight.',
    descriptionHi:
      'हरड़, बहेड़ा और आँवला का शास्त्रीय 1:2:3 अनुपात — पाचन सुधार, पेट की शुद्धि और नेत्र ज्योति के लिए।',
    imageUrl: '/src/assets/images/product_ashwagandha_powder_1795942027536.jpg',
    dosageEn: '1 teaspoon with lukewarm water at night.',
    dosageHi: 'रात में सोने से पहले गुनगुने पानी के साथ 1 चम्मच।',
  },
];

export const HERBS_CATALOG: Herb[] = [
  {
    id: 'amla',
    nameEn: 'Indian Gooseberry (Amla)',
    nameHi: 'आँवला (आमलकी)',
    sanskritName: 'Amalaki',
    botanicalName: 'Phyllanthus emblica',
    dosha: 'tridosha',
    inChyawanprash: true,
    summaryEn:
      'The primary foundational fruit of Chyawanprash, offering one of nature’s most heat-stable concentrations of Vitamin C and polyphenols.',
    summaryHi:
      'च्यवनप्राश का मुख्य आधार फल, जो प्राकृतिक विटामिन-C और एंटीऑक्सीडेंट का सर्वोत्तम स्रोत है और तीनों दोषों को संतुलित करता है।',
    benefitsEn: ['Strengthens innate immunity & hemoglobin', 'Supports liver vitality and skin radiance', 'Improves digestion without aggravating Pitta'],
    benefitsHi: ['रोग प्रतिरोधक क्षमता और हीमोग्लोबिन बढ़ाए', 'लिवर को स्वस्थ रखे और त्वचा में निखार लाए', 'पित्त बढ़ाए बिना पाचन को मजबूत बनाए'],
    usageEn: 'Core pulp (60%+) of 52-Herb AK Ayurveda Chyawanprash.',
    usageHi: '52 जड़ी-बूटियों वाले ए के आयुर्वेदा च्यवनप्राश का मुख्य आधार (60%+ ताजा गूदा)।',
    seasonEn: 'All Seasons (Peak harvest: Nov–Feb)',
    seasonHi: 'सभी मौसम (ताजा फसल: नवंबर–फरवरी)',
  },
  {
    id: 'ashwagandha',
    nameEn: 'Ashwagandha',
    nameHi: 'अश्वगंधा',
    sanskritName: 'Ashwagandha',
    botanicalName: 'Withania somnifera',
    dosha: 'vata-kapha',
    inChyawanprash: true,
    summaryEn:
      'Revered Rasayana adaptogen native to arid Rajasthan soils that restores nervous system calm, muscular strength, and restful sleep.',
    summaryHi:
      'राजस्थान की भूमि में उगने वाली प्रमुख रसायन जड़ी-बूटी, जो मानसिक तनाव कम कर शारीरिक बल, ऊर्जा और गहरी नींद प्रदान करती है।',
    benefitsEn: ['Reduces cortisol and daily mental fatigue', 'Enhances endurance and bone-muscle strength', 'Promotes deep, restorative sleep cycles'],
    benefitsHi: ['तनाव और मानसिक थकान को कम करे', 'शारीरिक सहनशक्ति और मांसपेशियों को मजबूत बनाए', 'गहरी और शांत नींद में सहायक'],
    usageEn: 'Decoction infused in Chyawanprash & pure Nagori Churna.',
    usageHi: 'च्यवनप्राश काढ़े और शुद्ध नागौरी चूर्ण में प्रयुक्त।',
    seasonEn: 'Winter & Autumn',
    seasonHi: 'सर्दी और शरद ऋतु',
  },
  {
    id: 'giloy',
    nameEn: 'Giloy (Guduchi)',
    nameHi: 'गिलोय (अमृता)',
    sanskritName: 'Amrita / Guduchi',
    botanicalName: 'Tinospora cordifolia',
    dosha: 'tridosha',
    inChyawanprash: true,
    summaryEn:
      'Called "Amrita" (nectar of longevity) in Charaka Samhita, Giloy purifies blood and fortifies defenses against seasonal fevers.',
    summaryHi:
      'चरक संहिता में ‘अमृता’ नाम से प्रसिद्ध गिलोय रक्त को शुद्ध करती है और बदलते मौसम के संक्रमण व बुखार से रक्षा करती है।',
    benefitsEn: ['Modulates healthy immune response', 'Detoxifies liver and balances blood sugar', 'Relieves recurring seasonal allergies'],
    benefitsHi: ['इम्युनिटी सिस्टम को प्राकृतिक रूप से सशक्त बनाए', 'लिवर डिटॉक्स करे और शुगर संतुलित रखे', 'मौसमी एलर्जी व सर्दी-जुकाम से बचाव'],
    usageEn: 'Slow-boiled stem decoction in Chyawanprash & Immunity Elixir.',
    usageHi: 'च्यवनप्राश और गिलोय-तुलसी इम्युनिटी रस में प्रमुख घटक।',
    seasonEn: 'Monsoon & Winter',
    seasonHi: 'वर्षा और शीत ऋतु',
  },
  {
    id: 'kesar',
    nameEn: 'Kashmiri Saffron (Kesar)',
    nameHi: 'कश्मीरी केसर (कुंकुम)',
    sanskritName: 'Kumkuma',
    botanicalName: 'Crocus sativus',
    dosha: 'tridosha',
    inChyawanprash: true,
    summaryEn:
      'Hand-picked Pampore saffron stigmas that impart warming vitality, uplift mood, and help transport herbs deep into bodily tissues.',
    summaryHi:
      'पंपोर (कश्मीर) के शुद्ध केसर रेशे, जो शरीर को प्राकृतिक ऊष्मा, उत्साह, हृदय बल और त्वचा को कांति देते हैं।',
    benefitsEn: ['Acts as a Yogavahi (bio-enhancer) for herbs', 'Supports heart circulation and winter warmth', 'Enhances natural complexion and mood'],
    benefitsHi: ['अन्य जड़ी-बूटियों का असर बढ़ाने वाला योगवाही', 'हृदय स्वास्थ्य और सर्दियों में ऊष्मा हेतु उत्तम', 'मन को प्रसन्न रखे और त्वचा को निखारे'],
    usageEn: 'Infused during final cooling phase of AK Ayurveda Chyawanprash.',
    usageHi: 'ए के आयुर्वेदा च्यवनप्राश के अंतिम चरण में शुद्ध केसर मिश्रित।',
    seasonEn: 'Winter',
    seasonHi: 'सर्दी का मौसम',
  },
  {
    id: 'brahmi',
    nameEn: 'Brahmi',
    nameHi: 'ब्राह्मी',
    sanskritName: 'Brahmi',
    botanicalName: 'Bacopa monnieri',
    dosha: 'pitta-kapha',
    inChyawanprash: true,
    summaryEn:
      'Premier Medhya Rasayana herb cherished for sharpening memory, focus, and calm cognitive clarity across students and seniors.',
    summaryHi:
      'विद्यार्थियों और बड़ों की स्मरण शक्ति, एकाग्रता और मानसिक शांति के लिए सर्वोत्तम मेध्य रसायन औषधि।',
    benefitsEn: ['Supports memory retention and concentration', 'Cools excess mental Pitta and restlessness', 'Nourishes scalp and hair roots'],
    benefitsHi: ['याददाश्त और एकाग्रता को बढ़ाए', 'मानसिक बेचैनी और चिड़चिड़ापन शांत करे', 'बालों की जड़ों को पोषण दे'],
    usageEn: 'Leaf decoction in Chyawanprash & morning herbal infusions.',
    usageHi: 'च्यवनप्राश काढ़े और प्रातःकालीन हर्बल टॉनिक में उपयोगी।',
    seasonEn: 'Summer & Spring',
    seasonHi: 'गर्मी और वसंत ऋतु',
  },
  {
    id: 'shatavari',
    nameEn: 'Shatavari',
    nameHi: 'शतावरी',
    sanskritName: 'Shatavari',
    botanicalName: 'Asparagus racemosus',
    dosha: 'vata-pitta',
    inChyawanprash: true,
    summaryEn:
      'Cooling, deeply nourishing root that replenishes Ojas, supports hormonal harmony, and soothes digestive acidity.',
    summaryHi:
      'शीतल और पौष्टिक जड़ जो शरीर में ओज बढ़ाती है, हार्मोन संतुलन में मदद करती है और एसिडिटी को शांत करती है।',
    benefitsEn: ['Nourishes vitality and reproductive wellness', 'Soothes stomach lining and hyperacidity', 'Restores energy during convalescence'],
    benefitsHi: ['शारीरिक कमजोरी दूर कर ऊर्जा बढ़ाए', 'पेट की जलन और एसिडिटी में राहत', 'महिला स्वास्थ्य एवं हार्मोन संतुलन के लिए श्रेष्ठ'],
    usageEn: 'Key Dashamoola-companion herb in AK Chyawanprash.',
    usageHi: 'ए के च्यवनप्राश का पोषक रसायन घटक।',
    seasonEn: 'All Seasons',
    seasonHi: 'सभी मौसम',
  },
  {
    id: 'pippali',
    nameEn: 'Long Pepper (Pippali)',
    nameHi: 'पिप्पली (छोटी पीपल)',
    sanskritName: 'Pippali',
    botanicalName: 'Piper longum',
    dosha: 'vata-kapha',
    inChyawanprash: true,
    summaryEn:
      'Warming respiratory rejuvenator that clears bronchial mucus and dramatically boosts nutrient bioavailability of herbal formulations.',
    summaryHi:
      'श्वसन तंत्र को मजबूत करने वाली औषधि जो फेफड़ों से कफ साफ करती है और औषधियों के अवशोषण को बढ़ाती है।',
    benefitsEn: ['Clears chest congestion and strengthens lungs', 'Kindles digestive Agni without excess burn', 'Enhances absorption of Amla and Kesar'],
    benefitsHi: ['फेफड़ों और श्वसन मार्ग को स्वच्छ रखे', 'पाचन अग्नि को संतुलित व सक्रिय करे', 'आँवला व केसर के पोषक तत्वों का अवशोषण बढ़ाए'],
    usageEn: 'Fine Prakshepa spice powder folded into Chyawanprash.',
    usageHi: 'च्यवनप्राश में प्रक्षेप द्रव्य के रूप में शामिल।',
    seasonEn: 'Winter & Monsoon',
    seasonHi: 'सर्दी और बरसात',
  },
  {
    id: 'tulsi',
    nameEn: 'Holy Basil (Panch-Tulsi)',
    nameHi: 'तुलसी (पंच-तुलसी)',
    sanskritName: 'Tulasi',
    botanicalName: 'Ocimum tenuiflorum',
    dosha: 'vata-kapha',
    inChyawanprash: false,
    summaryEn:
      'Sacred household healer rich in eugenol and essential botanical oils for throat comfort, clear breathing, and stress balance.',
    summaryHi:
      'हर भारतीय घर की पवित्र औषधि, जो गले की खराश, जुकाम, श्वसन शुद्धि और तनाव में अद्भुत लाभ देती है।',
    benefitsEn: ['Soothes sore throat and seasonal cough', 'Supports clear sinus and lung capacity', 'Natural antioxidant and adaptogen'],
    benefitsHi: ['गले की खराश और मौसमी खाँसी में तुरंत राहत', 'साइनस और फेफड़ों की क्षमता बढ़ाए', 'प्राकृतिक एंटीऑक्सीडेंट और रोगनाशक'],
    usageEn: 'Core extract of AK Giloy & Panch-Tulsi Elixir.',
    usageHi: 'ए के गिलोय व पंच-तुलसी रस का प्रमुख घटक।',
    seasonEn: 'All Seasons',
    seasonHi: 'सभी मौसम',
  },
  {
    id: 'mulethi',
    nameEn: 'Licorice Root (Mulethi)',
    nameHi: 'मुलेठी (यष्टिमधु)',
    sanskritName: 'Yashtimadhu',
    botanicalName: 'Glycyrrhiza glabra',
    dosha: 'vata-pitta',
    inChyawanprash: true,
    summaryEn:
      'Naturally sweet, soothing root prized by classical Vaidyas for vocal clarity, throat comfort, and gastric mucosal protection.',
    summaryHi:
      'प्राकृतिक मीठी जड़ जो गले की मधुरता, सूखी खाँसी में आराम और पेट के छालों व एसिडिटी से रक्षा करती है।',
    benefitsEn: ['Calms dry cough and hoarse voice', 'Protects digestive lining naturally', 'Supports adrenal stamina'],
    benefitsHi: ['सूखी खाँसी और गले की बैठती आवाज में लाभदायक', 'पाचन नली की रक्षा करे', 'शारीरिक थकान कम करे'],
    usageEn: 'Slow-decocted in AK Chyawanprash herbal base.',
    usageHi: 'ए के च्यवनप्राश के काढ़े में धीमी आँच पर पकाई गई।',
    seasonEn: 'Winter & Spring',
    seasonHi: 'सर्दी और वसंत',
  },
];

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'chyawanprash-right-way',
    titleEn: 'The Classical Way to Take Chyawanprash for Maximum Winter Immunity',
    titleHi: 'सर्दियों में च्यवनप्राश खाने का सही समय, मात्रा और आयुर्वेदिक तरीका',
    categoryEn: 'Immunity & Rasayana',
    categoryHi: 'इम्युनिटी एवं रसायन',
    dateEn: 'November 18, 2026',
    dateHi: '18 नवंबर 2026',
    readTimeEn: '4 min read',
    readTimeHi: '4 मिनट पढ़ें',
    authorEn: 'Vaidya Acharya Rajesh Sharma, Churu',
    authorHi: 'वैद्य आचार्य राजेश शर्मा, चूरू',
    excerptEn:
      'Why warm milk acts as an Anupana carrier for Chyawanprash’s 52 herbs, and how children, adults, and seniors should time their daily spoonful.',
    excerptHi:
      'जानिए क्यों गुनगुना दूध ए के आयुर्वेदा च्यवनप्राश की 52 जड़ी-बूटियों के लिए सर्वोत्तम अनुपान है और बच्चों से लेकर बुजुर्गों तक इसकी सही मात्रा क्या होनी चाहिए।',
    imageUrl: '/src/assets/images/hero_chyawanprash_showcase_1795942025833.jpg',
    bodyEn: [
      'In the Charaka Samhita, Chyawanprash is placed at the pinnacle of Rasayana therapy—formulations designed not merely to treat illness, but to rebuild cellular Ojas (vital immunity) year-round.',
      'The single most common mistake families make is taking Chyawanprash with cold water or immediately after a heavy meal. Ayurveda recommends taking 1 to 2 teaspoons on an empty stomach in the morning or 30 minutes before bedtime, followed by half a cup of warm A2 cow milk.',
      'Warm milk serves as an Anupana (carrier vehicle): its healthy lipids carry fat-soluble compounds from Bilona Ghee, Ashwagandha, and Kashmiri Kesar directly to deeper tissues while buffering the warming spices like Pippali and Cinnamon.',
      'For children aged 5 to 12, half a teaspoon daily builds respiratory resilience against school-season colds. For diabetic elders, AK Madhushunya Sugar-Free Chyawanprash with lukewarm water offers the same 52-herb strength without refined sugar spikes.',
    ],
    bodyHi: [
      'चरक संहिता में च्यवनप्राश को सर्वश्रेष्ठ ‘रसायन’ माना गया है — यह केवल बीमारी ठीक करने की दवा नहीं, बल्कि शरीर के ओज (प्राकृतिक रोग प्रतिरोधक शक्ति) को जड़ से मजबूत करने वाला पोषण है।',
      'अक्सर लोग च्यवनप्राश को भारी भोजन के तुरंत बाद या ठंडे पानी के साथ खा लेते हैं। आयुर्वेद के अनुसार, इसे सुबह खाली पेट या रात को भोजन के 1–2 घंटे बाद 1 से 2 चम्मच लेकर ऊपर से गुनगुना देसी गाय का दूध पीना सबसे उत्तम है।',
      'गुनगुना दूध ‘अनुपान’ (वाहक) का काम करता है — यह बिलोना घी, अश्वगंधा और कश्मीरी केसर के सूक्ष्म तत्वों को शरीर की गहराई तक पहुँचाता है और पिप्पली व दालचीनी की उष्णता को संतुलित रखता है।',
      '5 से 12 वर्ष के बच्चों के लिए आधा चम्मच और बड़ों के लिए 1–2 चम्मच प्रतिदिन पर्याप्त है। मधुमेह रोगी ए के मधुशून्य शुगर-फ्री च्यवनप्राश को गुनगुने पानी के साथ निश्चिंत होकर ले सकते हैं।',
    ],
  },
  {
    id: '52-herbs-inside-jar',
    titleEn: 'Inside Our Churu Brass Kettle: How 52 Herbs Become AK Ayurveda Chyawanprash',
    titleHi: 'चूरू की हमारी पीतल की कड़ाही से जार तक: 52 जड़ी-बूटियों वाले ए के आयुर्वेदा च्यवनप्राश की कथा',
    categoryEn: 'Craftsmanship',
    categoryHi: 'निर्माण कला',
    dateEn: 'November 10, 2026',
    dateHi: '10 नवंबर 2026',
    readTimeEn: '5 min read',
    readTimeHi: '5 मिनट पढ़ें',
    authorEn: 'AK Ayurveda Apothecary Desk',
    authorHi: 'ए के आयुर्वेदा औषधशाला डेस्क',
    excerptEn:
      'Industrial factories rush Chyawanprash in 4 hours using dried Amla powder. Discover why our 18-hour traditional Kwath decoction preserves living potency.',
    excerptHi:
      'बड़ी फैक्ट्रियाँ सूखे आँवला पाउडर से 4 घंटे में च्यवनप्राश बना देती हैं। जानिए क्यों हमारी 18 घंटे की पारंपरिक क्वाथ विधि में असली गुण सुरक्षित रहते हैं।',
    imageUrl: '/src/assets/images/herbs_apothecary_editorial_1795942029552.jpg',
    bodyEn: [
      'Authentic Chyawanprash begins in winter when fresh green wild Amla arrives at our Churu facility. We never substitute fresh Amla with cheap dehydrated powder.',
      'Step 1 is the 12-hour Kwath (decoction): 36 classical roots and barks including Dashamoola, Giloy, Shatavari, and Mulethi are simmered gently in copper-lined brass vessels until water reduces to one-fourth its volume.',
      'Fresh Amla is steamed inside a muslin cloth suspended in that exact herbal decoction, absorbing every botanical essence. The deseeded pulp is then slowly sautéed in pure Bilona cow ghee and sesame oil until fragrant.',
      'Only after the jam cools below 40°C do we hand-fold wild forest honey, Kashmiri saffron, green cardamom, and bamboo manna (Vanshlochan)—preserving honey’s live enzymes strictly according to Ayurvedic scripture.',
    ],
    bodyHi: [
      'असली च्यवनप्राश की शुरुआत सर्दियों में ताजे हरे जंगली आँवलों से होती है। हम कभी भी सस्ते सूखे आँवला पाउडर का उपयोग नहीं करते।',
      'पहले चरण में 12 घंटे तक दशमूल, गिलोय, शतावरी और मुलेठी सहित 36 जड़ी-बूटियों का धीमी आँच पर काढ़ा (क्वाथ) तैयार किया जाता है जब तक पानी एक-चौथाई न रह जाए।',
      'ताजे हरे आँवलों को मलमल की पोटली में बाँधकर इसी हर्बल काढ़े में पकाया जाता है ताकि हर बूँद में जड़ी-बूटियों का अर्क समा जाए। इसके बाद बीज निकालकर शुद्ध बिलोना गाय के घी और तिल के तेल में भुना जाता है।',
      'जब मिश्रण 40°C से कम तापमान पर ठंडा हो जाता है, तभी इसमें कच्चा जंगली शहद, कश्मीरी केसर, छोटी इलायची और वंशलोचन मिलाया जाता है — ताकि शहद के प्राकृतिक गुण पूरी तरह जीवित रहें।',
    ],
  },
  {
    id: 'dinacharya-dosha-balance',
    titleEn: 'Ayurvedic Dinacharya: Balancing Vata, Pitta & Kapha in Desert Climates',
    titleHi: 'आयुर्वेदिक दिनचर्या: बदलते मौसम में वात, पित्त और कफ को संतुलित कैसे रखें',
    categoryEn: 'Daily Wellness',
    categoryHi: 'दैनिक स्वास्थ्य',
    dateEn: 'October 29, 2026',
    dateHi: '29 अक्टूबर 2026',
    readTimeEn: '3 min read',
    readTimeHi: '3 मिनट पढ़ें',
    authorEn: 'Dr. Meenakshi Rathore, BAMS',
    authorHi: 'डॉ. मीनाक्षी राठौड़ (BAMS)',
    excerptEn:
      'Living in Rajasthan’s extreme temperature swings challenges digestion and joints. Follow five effortless daily habits rooted in classical Ayurveda.',
    excerptHi:
      'राजस्थान जैसे तेज मौसमी उतार-चढ़ाव वाले क्षेत्रों में पाचन और जोड़ों का ध्यान रखने के 5 सरल आयुर्वेदिक नियम।',
    imageUrl: '/src/assets/images/product_ashwagandha_powder_1795942027536.jpg',
    bodyEn: [
      'Rajasthan’s crisp winter mornings and warm afternoons naturally elevate Vata Dosha, often showing up as dry skin, erratic digestion, or restless sleep.',
      'Start the day with a glass of lukewarm water infused with a pinch of ginger or 20ml of AK Giloy-Tulsi Elixir to gently awaken digestive Agni.',
      'Keep lunch as your main warm meal between 12 PM and 1:30 PM when Pitta digestive strength peaks. End the evening with light dinner before 8 PM and a warm spoonful of Chyawanprash or Ashwagandha milk.',
    ],
    bodyHi: [
      'राजस्थान की ठंडी सुबह और बदलते तापमान से शरीर में वात दोष बढ़ने लगता है, जिससे त्वचा में रूखापन, जोड़ों में जकड़न और नींद में कमी दिखती है।',
      'सुबह की शुरुआत एक गिलास गुनगुने पानी या 20 मिली ए के गिलोय-तुलसी रस से करें ताकि पाचन अग्नि धीरे-धीरे जाग्रत हो।',
      'दोपहर 12 से 1:30 बजे के बीच मुख्य ताजा भोजन करें जब पाचन शक्ति सबसे प्रबल होती है। रात का भोजन हल्का रखें और सोने से पहले गुनगुने दूध के साथ च्यवनप्राश या अश्वगंधा लें।',
    ],
  },
  {
    id: 'giloy-ashwagandha-synergy',
    titleEn: 'Giloy & Ashwagandha: The Natural Shield Against Seasonal Fatigue',
    titleHi: 'गिलोय और अश्वगंधा: मौसमी थकान और कमजोरी से बचने का प्राकृतिक कवच',
    categoryEn: 'Herbal Science',
    categoryHi: 'जड़ी-बूटी विज्ञान',
    dateEn: 'October 14, 2026',
    dateHi: '14 अक्टूबर 2026',
    readTimeEn: '4 min read',
    readTimeHi: '4 मिनट पढ़ें',
    authorEn: 'Vaidya Acharya Rajesh Sharma, Churu',
    authorHi: 'वैद्य आचार्य राजेश शर्मा, चूरू',
    excerptEn:
      'How pairing immune-modulating Giloy in the morning with grounding Ashwagandha at night restores stamina without synthetic stimulants.',
    excerptHi:
      'जानिए सुबह गिलोय और रात में अश्वगंधा का संयोजन किस तरह बिना किसी कृत्रिम टॉनिक के शरीर में नई स्फूर्ति भरता है।',
    imageUrl: '/src/assets/images/product_giloy_tulsi_elixir_1795942028112.jpg',
    bodyEn: [
      'While caffeine gives a temporary jolt followed by a crash, classical Rasayana herbs rebuild deep cellular resilience gradually and safely.',
      'Giloy clears metabolic Ama (toxins) and keeps immune defenses alert during seasonal shifts. Ashwagandha calms overstimulated nerves at night so your body genuinely repairs itself during deep sleep.',
      'Both herbs are carefully balanced inside our 52-Herb AK Ayurveda Chyawanprash so busy families receive their synergy in a single delicious morning spoonful.',
    ],
    bodyHi: [
      'जहाँ चाय-कॉफी केवल थोड़ी देर की ताजगी देकर थकान बढ़ाती है, वहीं आयुर्वेदिक रसायन जड़ी-बूटियाँ शरीर की आंतरिक ऊर्जा को स्थायी रूप से मजबूत करती हैं।',
      'गिलोय शरीर से विषैले तत्व (आम) निकालकर इम्युनिटी को चौकन्ना रखती है, जबकि अश्वगंधा रात में नसों को शांत कर गहरी नींद में शरीर की मरम्मत करती है।',
      '52 जड़ी-बूटियों वाले ए के आयुर्वेदा च्यवनप्राश में इन दोनों का संतुलित समावेश है, जिससे पूरे परिवार को एक ही चम्मच में संपूर्ण पोषण मिल जाता है।',
    ],
  },
];

export const SEED_REVIEWS: ReviewRecord[] = [
  {
    id: 'seed-rev-1',
    userId: 'verified-churu-1',
    userName: 'रमेश कुमार प्रजापत (चूरू)',
    productId: 'ak-royal-chyawanprash-1kg',
    productName: 'AK Ayurveda Chyawanprash (52 Herbs)',
    rating: 5,
    comment:
      'बचपन में दादाजी जो शुद्ध देसी च्यवनप्राश बनाते थे, बिल्कुल वही स्वाद और केसर की खुशबू है। मेरे बच्चों और माता-पिता को इस सर्दी में एक बार भी जुकाम नहीं हुआ।',
    helpfulCount: 18,
    verifiedPurchase: true,
    createdAt: '2026-11-12',
  },
  {
    id: 'seed-rev-2',
    userId: 'verified-jaipur-2',
    userName: 'Sunita Agarwal (Jaipur)',
    productId: 'ak-sugarfree-chyawanprash-1kg',
    productName: 'AK Madhushunya Sugar-Free Chyawanprash',
    rating: 5,
    comment:
      'Ordered the Sugar-Free jar for my father. Genuine herbal aroma without artificial sweeteners, packed safely in a thick glass jar and delivered to Jaipur in 2 days.',
    helpfulCount: 11,
    verifiedPurchase: true,
    createdAt: '2026-11-19',
  },
  {
    id: 'seed-rev-3',
    userId: 'verified-sikar-3',
    userName: 'डॉ. विक्रम सिंह (सीकर)',
    productId: 'ak-royal-chyawanprash-1kg',
    productName: '52 जड़ी-बूटियों वाला ए के आयुर्वेदा च्यवनप्राश',
    rating: 5,
    comment:
      'ताजे आँवले और असली बिलोना घी का स्वाद साफ महसूस होता है। चूरू के ए के आयुर्वेदा की शुद्धता पर पूरा भरोसा है।',
    helpfulCount: 14,
    verifiedPurchase: true,
    createdAt: '2026-11-22',
  },
];

export type FaqCategory = 'consumption' | 'storage' | 'shipping' | 'product' | 'orders';

export interface FaqItem {
  id: string;
  category: FaqCategory;
  qEn: string;
  qHi: string;
  aEn: string;
  aHi: string;
  tipsEn?: string[];
  tipsHi?: string[];
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-consume',
    category: 'consumption',
    qEn: 'How to consume 52-Herb AK Ayurveda Chyawanprash for best results?',
    qHi: '52 जड़ी-बूटियों वाले ए के आयुर्वेदा च्यवनप्राश का सेवन करने का सही तरीका क्या है?',
    aEn: 'Take 1 to 2 teaspoons (10–15 g) daily on an empty stomach in the morning or 30 minutes before bedtime, followed by half a cup of warm A2 cow milk or lukewarm water. Warm milk acts as an Ayurvedic Anupana (carrier) that helps absorb fat-soluble herbs, Bilona ghee, and Kashmiri saffron deeply into the tissues.',
    aHi: 'प्रतिदिन सुबह खाली पेट या रात को सोने से 30 मिनट पहले 1 से 2 चम्मच (10–15 ग्राम) च्यवनप्राश लें और ऊपर से आधा कप गुनगुना देसी गाय का दूध या गुनगुना पानी पिएँ। गुनगुना दूध आयुर्वेदिक अनुपान का काम करता है, जिससे बिलोना घी, केसर और 52 जड़ी-बूटियों का पोषण शरीर में गहराई तक अवशोषित होता है।',
    tipsEn: [
      'Adults: 1–2 teaspoons once or twice daily with warm milk',
      'Children (4–12 years): ½ teaspoon daily with warm milk',
      'Avoid taking with cold water or immediately after a heavy meal',
      'Can be enjoyed year-round; reduce to ½ teaspoon in peak summer if you have high Pitta',
    ],
    tipsHi: [
      'वयस्क: दिन में 1–2 बार 1 से 2 चम्मच गुनगुने दूध के साथ',
      'बच्चे (4–12 वर्ष): प्रतिदिन आधा चम्मच गुनगुने दूध के साथ',
      'ठंडे पानी या भारी भोजन के तुरंत बाद सेवन करने से बचें',
      'पूरे वर्ष लिया जा सकता है; तेज गर्मी में पित्त प्रकृति वाले आधा चम्मच लें',
    ],
  },
  {
    id: 'faq-storage',
    category: 'storage',
    qEn: 'What are the storage instructions and shelf life of AK Ayurveda Chyawanprash?',
    qHi: 'ए के आयुर्वेदा च्यवनप्राश को कैसे स्टोर करें और इसकी शेल्फ लाइफ कितनी है?',
    aEn: 'Store your glass jar tightly sealed in a cool, dry cupboard away from direct sunlight and kitchen steam. Because we use zero chemical preservatives, always scoop with a clean, completely dry spoon. Do not refrigerate, as cold temperatures harden the pure Bilona cow ghee and make the herbal paste difficult to scoop.',
    aHi: 'काँच के जार का ढक्कन कसकर बंद करके किसी ठंडी, सूखी और सीधी धूप से दूर जगह पर रखें। चूँकि इसमें कोई केमिकल प्रिजर्वेटिव नहीं है, इसलिए हमेशा साफ और पूरी तरह सूखे चम्मच का ही उपयोग करें। इसे फ्रिज में न रखें, क्योंकि ठंडक से शुद्ध बिलोना गाय का घी जम जाता है और पेस्ट सख्त हो सकता है।',
    tipsEn: [
      'Keep lid tightly closed in a cool, dry place (15°C–30°C)',
      'Always use a 100% dry spoon—never introduce moisture into the jar',
      'Do not refrigerate; room temperature preserves natural aroma and texture',
      'Shelf life: 12 months from packing date (best within 90 days after opening)',
    ],
    tipsHi: [
      'ढक्कन कसकर बंद रखें और सामान्य कमरे के तापमान (15°C–30°C) पर स्टोर करें',
      'हमेशा 100% सूखा और साफ चम्मच इस्तेमाल करें — जार में नमी न जाने दें',
      'फ्रिज में न रखें; सामान्य तापमान पर शुद्ध घी व केसर की सुगंध बनी रहती है',
      'शेल्फ लाइफ: पैकिंग तिथि से 12 माह (खोलने के 90 दिनों के भीतर सर्वोत्तम स्वाद)',
    ],
  },
  {
    id: 'faq-shipping',
    category: 'shipping',
    qEn: 'What are the shipping times and delivery charges across Rajasthan and India?',
    qHi: 'चूरू, राजस्थान और पूरे भारत में शिपिंग टाइम और डिलीवरी शुल्क क्या है?',
    aEn: 'Orders placed before 4:00 PM are dispatched the same day from our Churu apothecary in double-cushioned, shock-proof glass-jar packaging. Both 1 kg (₹950) and 500 g (₹599) Chyawanprash packs are inclusive of all taxes and free Pan-India delivery (free shipping on all orders ₹599+).',
    aHi: 'शाम 4:00 बजे से पहले किए गए ऑर्डर उसी दिन हमारी चूरू औषधशाला से डबल-कुशन सुरक्षित काँच-जार पैकिंग में डिस्पैच होते हैं। 1 किलो (₹950) और 500 ग्राम (₹599) दोनों च्यवनप्राश पैक सभी कर एवं मुफ्त पैन-इंडिया डिलीवरी सहित हैं (₹599+ के सभी ऑर्डर पर डिलीवरी मुफ्त)।',
    tipsEn: [
      'Churu City (Subash Chowk / Naya Bass): Same-day delivery or store pickup',
      'Rajasthan (Jaipur, Sikar, Bikaner, Jhunjhunu, Jodhpur): 2–3 business days',
      'Pan-India (Delhi NCR, Mumbai, Bengaluru & all states): 4–6 business days',
      'Live 4-stage tracking (Processing → Packed → Shipped → Delivered) in Account Dashboard',
    ],
    tipsHi: [
      'चूरू शहर (सुभाष चौक / नया बास): उसी दिन डिलीवरी या स्टोर पिकअप',
      'राजस्थान (जयपुर, सीकर, बीकानेर, झुंझुनूं, जोधपुर): 2–3 कार्यदिवस',
      'पूरे भारत में (दिल्ली NCR, मुंबई, बेंगलुरु व अन्य राज्य): 4–6 कार्यदिवस',
      'अकाउंट डैशबोर्ड में 4-चरणीय लाइव ऑर्डर ट्रैकिंग उपलब्ध',
    ],
  },
  {
    id: 'faq-1',
    category: 'product',
    qEn: 'What makes 52-Herb AK Ayurveda Chyawanprash different from commercial brands?',
    qHi: '52 जड़ी-बूटियों वाला ए के आयुर्वेदा च्यवनप्राश बाजार के अन्य ब्रांड्स से कैसे अलग है?',
    aEn: 'Commercial brands often use dried Amla powder, glucose syrup, and preservatives. We craft small batches in Churu using fresh seasonal green Amla pulp, 52 slow-decocted herbs, pure Bilona cow ghee, Kashmiri Kesar, and raw honey packed strictly in food-grade glass jars.',
    aHi: 'अधिकांश कमर्शियल ब्रांड सूखे आँवला पाउडर और ग्लूकोज सिरप का उपयोग करते हैं। हम चूरू में ताजे हरे आँवले के गूदे, 52 जड़ी-बूटियों के 12 घंटे पके काढ़े, शुद्ध बिलोना गाय के घी, असली कश्मीरी केसर और कच्चे शहद से काँच के जार में छोटे बैच तैयार करते हैं।',
  },
  {
    id: 'faq-3',
    category: 'consumption',
    qEn: 'Can diabetic patients or children take AK Ayurveda Chyawanprash?',
    qHi: 'क्या डायबिटीज (मधुमेह) के मरीज और बच्चे इसे खा सकते हैं?',
    aEn: 'Yes! Children aged 4+ can safely enjoy half a teaspoon of 52-Herb AK Ayurveda Chyawanprash daily. For diabetic individuals, we specifically prepare AK Madhushunya Sugar-Free Chyawanprash with zero refined sugar, enriched with Jamun seed extract and Giloy.',
    aHi: 'जी हाँ! 4 वर्ष से बड़े बच्चे प्रतिदिन आधा चम्मच 52 जड़ी-बूटियों वाला ए के आयुर्वेदा च्यवनप्राश ले सकते हैं। मधुमेह रोगियों के लिए हमारा विशेष बिना चीनी वाला ए के मधुशून्य शुगर-फ्री च्यवनप्राश (जामुन बीज व गिलोय युक्त) उपलब्ध है।',
  },
  {
    id: 'faq-4',
    category: 'orders',
    qEn: 'How do Loyalty Points (AyurPoints) and Discount Coupons work?',
    qHi: 'लॉयल्टी पॉइंट्स (AyurPoints) और डिस्काउंट कूपन कैसे काम करते हैं?',
    aEn: 'You earn 5% back in AyurPoints on every order, +50 welcome points on sign-up, and +25 bonus points for verified product reviews. Inside your Account Dashboard → Loyalty Points, you can redeem points for ₹50, ₹100, or ₹200 discount coupons or apply points directly at checkout.',
    aHi: 'आपको हर ऑर्डर पर 5% आयुर्वेद पॉइंट्स, साइन-अप पर +50 स्वागत पॉइंट्स और सत्यापित रिव्यू पर +25 बोनस पॉइंट्स मिलते हैं। अकाउंट डैशबोर्ड → लॉयल्टी पॉइंट्स में जाकर आप पॉइंट्स से ₹50, ₹100 या ₹200 के डिस्काउंट कूपन बना सकते हैं।',
  },
  {
    id: 'faq-5',
    category: 'orders',
    qEn: 'What payment methods are accepted and can I download an invoice?',
    qHi: 'कौन-कौन से पेमेंट विकल्प उपलब्ध हैं और क्या PDF इनवॉइस मिलेगा?',
    aEn: 'We support instant UPI (GPay, PhonePe, Paytm), Credit/Debit Cards, Net Banking, and Cash on Delivery (COD). Every order includes a downloadable formatted PDF invoice directly inside your Account Dashboard.',
    aHi: 'आप UPI (GPay, PhonePe, Paytm), क्रेडिट/डेबिट कार्ड, नेट बैंकिंग या कैश ऑन डिलीवरी (COD) से भुगतान कर सकते हैं। हर ऑर्डर का PDF इनवॉइस आपके अकाउंट डैशबोर्ड से तुरंत डाउनलोड किया जा सकता है।',
  },
];
