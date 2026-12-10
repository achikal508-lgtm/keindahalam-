import { Scene } from '../types/tour';
import boatPianemoImg from '../assets/images/scene_boat_pianemo_1791772771856.jpg';
import pianemoPanoramaImg from '../assets/images/scene_pianemo_panorama_1791772783712.jpg';
import coralReefImg from '../assets/images/scene_underwater_coral_reef_1791772796606.jpg';
import mantaStationImg from '../assets/images/scene_manta_station_1791772808723.jpg';
import sunsetBoatImg from '../assets/images/scene_sunset_boat_raja_ampat_1791772820157.jpg';

export const RAJA_AMPAT_SCENES: Scene[] = [
  {
    id: 'scene-boat-approach',
    order: 1,
    type: 'surface',
    title: {
      id: 'Pelayaran Menuju Pianemo',
      en: 'Sailing Towards Pianemo'
    },
    locationName: {
      id: 'Selat Dampier & Kepulauan Fam',
      en: 'Dampier Strait & Fam Islands'
    },
    subtitle: {
      id: 'Di Atas Perahu Kayu Tradisional Menyusuri Air Pirus',
      en: 'Aboard a Traditional Wooden Vessel Across Turquoise Waters'
    },
    imagePath: boatPianemoImg,
    initialYaw: 180,
    initialPitch: -5,
    fov: 75,
    durationSeconds: 45,
    narration: {
      id: 'Selamat datang di Raja Ampat, Papua Barat Daya. Kita memulai ekspedisi di atas perahu kayu tradisional, membelah perairan jernih bergradasi toska menuju gugusan karst legendaris Pianemo. Udara pagi terasa sejuk, diiringi desir angin laut dan gemericik ombak di lambung kapal.',
      en: 'Welcome to Raja Ampat, Southwest Papua. We begin our expedition aboard a traditional wooden longboat, gliding across crystalline turquoise lagoons towards the mythical limestone karst of Pianemo. The morning breeze carries the fragrance of the ocean.'
    },
    actionPrompt: {
      id: 'Jelajahi Puncak Karst Pianemo',
      en: 'Ascend to Pianemo Karst Vista',
      targetSceneId: 'scene-pianemo-overview',
      actionType: 'next'
    },
    hotspots: [
      {
        id: 'hs-boat-culture',
        yaw: 180,
        pitch: -24,
        category: 'culture',
        title: {
          id: 'Perahu Longboat Tradisional Papua',
          en: 'Papuan Traditional Longboat'
        },
        shortDesc: {
          id: 'Urat nadi mobilitas suku Maya dan Matbat di kepulauan Raja Ampat.',
          en: 'Lifeline mobility of the indigenous Maya and Matbat peoples of Raja Ampat.'
        },
        details: {
          id: 'Perahu kayu tradisional dibuat dari kayu besi dan merbau lokal dengan ketahanan tinggi terhadap air asin. Selama berabad-abad, masyarakat adat mengarungi selat berarus kuat dengan membaca rasi bintang, arah angin musim, dan perilaku lumba-lumba penuntun.',
          en: 'Handcrafted from durable ironwood and local timber, these wooden vessels have sailed Raja Ampat’s vigorous strait currents for generations. Traditional navigators rely on celestial maps, seasonal currents, and resident pod guides.'
        },
        conservationTips: {
          id: [
            'Dukung motor perahu berbahan bakar ramah lingkungan.',
            'Hargai nelayan tradisional yang menggunakan alat tangkap pasif ramah karang.'
          ],
          en: [
            'Support eco-friendly outboard boat motors to minimize marine emissions.',
            'Respect artisanal indigenous fishers using non-destructive fishing lines.'
          ]
        }
      },
      {
        id: 'hs-karst-geology',
        yaw: 220,
        pitch: 12,
        category: 'geology',
        title: {
          id: 'Tebing Karst Purba 250 Juta Tahun',
          en: '250-Million-Year-Old Ancient Karst Towers'
        },
        shortDesc: {
          id: 'Formasi batuan kapur Jura terangkat dengan puncak rimbun hutan hujan.',
          en: 'Uplifted Jurassic limestone towers crowned with lush tropical canopy.'
        },
        details: {
          id: 'Kepulauan karst ini terbentuk dari endapan kerangka kalsium koral laut purba ratusan juta tahun lalu yang terangkat oleh aktivitas tektonik lempeng Pasifik dan Indo-Australia. Tebing terjalnya menjadi habitat anggrek liar endemik (Dendrobium) dan burung kakatua raja.',
          en: 'These sheer limestone towers were formed from compressed calcium remnants of prehistoric coral reefs, pushed skyward by tectonic convergence. Their crags harbor endemic wild orchids and Palm Cockatoos.'
        },
        conservationTips: {
          id: [
            'Dilarang memanjat formasi karst rapuh tanpa jalur konservasi resmi.',
            'Jaga kelestarian flora tebing karst dari pencurian flora liar.'
          ],
          en: [
            'Refrain from scaling fragile karst cliffs outside designated timber walkways.',
            'Protect cliff-dwelling rare orchids from illicit harvesting.'
          ]
        }
      },
      {
        id: 'hs-sasi-concept',
        yaw: 140,
        pitch: 6,
        category: 'conservation',
        title: {
          id: 'Sistem Konservasi Adat: Sasi Laut',
          en: 'Indigenous Marine Stewardship: Sasi Laut'
        },
        shortDesc: {
          id: 'Hukum adat pelarangan tangkap musiman untuk pemulihan stok ikan.',
          en: 'Traditional seasonal fishing moratorium allowing marine stocks to rejuvenate.'
        },
        details: {
          id: 'Sasi Laut adalah kearifan lokal sakral suku di Papua. Selama periode sasi (seringkali 6 hingga 18 bulan), zona tertentu ditutup rapat dari aktivitas penangkapan tripang, lola, dan ikan. Upacara buka sasi hanya dilakukan saat alam telah melimpah.',
          en: 'Sasi Laut is an ancestral customary taboo practiced across Papua. Specific maritime zones are cordoned off for 6 to 18 months, forbidding any harvesting of sea cucumbers, trochus shells, or groupers until biomass naturally replenishes.'
        },
        conservationTips: {
          id: [
            'Taati batas zona inti konservasi adat yang ditetapkan para tetua kampung.',
            'Kontribusikan retribusi pariwisata lingkungan untuk kesejahteraan warga lokal.'
          ],
          en: [
            'Honor customary no-take sanctuary boundaries demarcated by village elders.',
            'Ensure marine tourism environmental fees directly empower local community patrols.'
          ]
        }
      }
    ]
  },
  {
    id: 'scene-pianemo-overview',
    order: 2,
    type: 'surface',
    title: {
      id: 'Panorama Karst Pianemo',
      en: 'Pianemo Karst Archipelago'
    },
    locationName: {
      id: 'Bukit Bintang Pianemo, Kepulauan Fam',
      en: 'Pianemo Star Lagoon Viewpoint, Fam Archipelago'
    },
    subtitle: {
      id: 'Gugusan Zamrud di Atas Teluk Biru Raja Ampat',
      en: 'Emerald Islets Adorning Sapphire Marine Lagoons'
    },
    imagePath: pianemoPanoramaImg,
    initialYaw: 175,
    initialPitch: -10,
    fov: 78,
    durationSeconds: 50,
    narration: {
      id: 'Dari gardu pandang Pianemo, panorama magis terbentang luas: puluhan kerucut karst hijau zamrud tersebar di atas laguna bergradasi toska ke biru safir. Inilah jantung Segitiga Terumbu Karang Dunia. Siapkan masker selam Anda — mari kita menyelam menyentuh kehidupan bawah lautnya yang memesona!',
      en: 'From the heights of Pianemo, an awe-inspiring panorama unfurls: dozens of emerald karst cones scattered across lagoons shifting from turquoise to deep cobalt. This is the epicenter of the Coral Triangle. Prepare your dive mask — let us dive beneath the surface!'
    },
    actionPrompt: {
      id: 'Menyelam ke Bawah Laut',
      en: 'Dive into the Coral Reef',
      targetSceneId: 'scene-coral-garden',
      actionType: 'dive'
    },
    hotspots: [
      {
        id: 'hs-coral-triangle',
        yaw: 168,
        pitch: -15,
        category: 'biodiversity',
        title: {
          id: 'Jantung Segitiga Karang Dunia (Coral Triangle)',
          en: 'Epicenter of the Global Coral Triangle'
        },
        shortDesc: {
          id: 'Titik dengan keanekaragaman hayati laut paling padat di planet bumi.',
          en: 'The highest marine biodiversity density recorded anywhere on Earth.'
        },
        details: {
          id: 'Meskipun hanya mencakup kurang dari 1.6% luas samudra dunia, kawasan Segitiga Karang menaungi 76% spesies karang pembangun terumbu dunia dan lebih dari 3.000 spesies ikan laut. Raja Ampat dijuluki "pabrik spesies" karena arus laut yang mempertemukan Samudra Pasifik dan Samudra Hindia.',
          en: 'Covering less than 1.6% of oceanic area, the Coral Triangle shelters 76% of all reef-building coral species and over 3,000 fish species. Raja Ampat serves as a global genetic nursery driven by the Indonesian Throughflow currents.'
        },
        conservationTips: {
          id: [
            'Hanya gunakan tabir surya aman karang (mineral reef-safe, bebas oxybenzone).',
            'Jangan membawa pulang pecahan karang atau cangkang moluska mati.'
          ],
          en: [
            'Wear strictly reef-safe mineral sunscreen (free from oxybenzone and octinoxate).',
            'Never take dead coral fragments or shells from the lagoons.'
          ]
        }
      },
      {
        id: 'hs-unesco-geopark',
        yaw: 215,
        pitch: -2,
        category: 'conservation',
        title: {
          id: 'UNESCO Global Geopark Raja Ampat',
          en: 'UNESCO Global Geopark Raja Ampat'
        },
        shortDesc: {
          id: 'Warisan geologi dunia berstatus konservasi internasional.',
          en: 'World geological heritage designated with international conservation status.'
        },
        details: {
          id: 'Diresmikan sebagai UNESCO Global Geopark pada Mei 2023, Raja Ampat diakui dunia atas keutuhan bentang alam karst tropis terpanjang, gua bawah air prasejarah, dan integrasi perlindungan ekologis dengan tradisi budaya maritim Papua.',
          en: 'Designated as a UNESCO Global Geopark in May 2023, Raja Ampat is globally revered for the world’s most intact tropical karst landscape, submerged prehistoric caves, and harmonious integration with indigenous Papuan maritime custody.'
        },
        conservationTips: {
          id: [
            'Bawa pulang kembali seluruh sampah non-organik ke daratan utama Sorong.',
            'Dukung pengelolaan sampah berbasis desa di pulau-pulau kecil.'
          ],
          en: [
            'Pack out all non-biodegradable waste back to Sorong mainland.',
            'Support village-based plastic waste sorting programs on outer islands.'
          ]
        }
      },
      {
        id: 'hs-dive-dive-btn',
        yaw: 175,
        pitch: -32,
        category: 'biodiversity',
        title: {
          id: 'Pintu Masuk Terumbu Karang Bawah Laut',
          en: 'Underwater Reef Gateway'
        },
        shortDesc: {
          id: 'Klik tombol Menyelam di bawah untuk turun ke kedalaman 12 meter.',
          en: 'Click Dive below to descend 12 meters into the flourishing coral gardens.'
        },
        details: {
          id: 'Air laut di sekitar laguna Pianemo memiliki visibilitas hingga 30 meter dengan suhu rata-rata 28–29°C sepanjang tahun. Arus vertikal membawa nutrisi kaya plankton yang menghidupi jutaan karang lunak dan keras.',
          en: 'Waters surrounding Pianemo boast up to 30-meter visibility with tropical temperatures hovering at 28–29°C year-round. Upwelling currents deliver plankton nutrition that powers one of Earth’s greatest living structures.'
        },
        conservationTips: {
          id: [
            'Pastikan teknik buoyancy terkontrol sempurna sebelum menyelam.',
            'Jangan pernah menginjak atau menendang terumbu karang dengan fins.'
          ],
          en: [
            'Master neutral buoyancy control prior to entering delicate reef zones.',
            'Never step on or strike living coral colonies with dive fins.'
          ]
        }
      }
    ]
  },
  {
    id: 'scene-coral-garden',
    order: 3,
    type: 'underwater',
    title: {
      id: 'Taman Karang & Penyu Sisik',
      en: 'Coral Gardens & Hawksbill Turtle'
    },
    locationName: {
      id: 'Terumbu Karang Sawandarek & Yenbuba',
      en: 'Sawandarek & Yenbuba Coral Sanctuary'
    },
    subtitle: {
      id: 'Surga 550+ Spesies Karang dan Kawanan Ikan Tropis',
      en: 'Sanctuary of 550+ Coral Species and Flamboyant Reef Dwellers'
    },
    imagePath: coralReefImg,
    initialYaw: 170,
    initialPitch: 0,
    fov: 72,
    durationSeconds: 55,
    narration: {
      id: 'Kita kini berada di bawah permukaan laut! Di hadapan kita, terumbu karang yang amat sehat bermekaran laksana taman bunga bawah samudra: karang meja, karang otak, dan acropora ungu cerah. Seekor penyu sisik berenang tenang di samping kawanan ribuan ikan karang anthias yang berdansa mengikuti arus.',
      en: 'We are now underwater! Before us, a flourishing coral garden blooms like an underwater flower meadow: vibrant purple Acropora, brain corals, and sea fans. A serene Hawksbill sea turtle glides gracefully as thousands of anthias dance in unison.'
    },
    actionPrompt: {
      id: 'Berenang ke Suaka Manta',
      en: 'Swim to Manta Sanctuary',
      targetSceneId: 'scene-manta-sanctuary',
      actionType: 'next'
    },
    hotspots: [
      {
        id: 'hs-turtle',
        yaw: 195,
        pitch: -4,
        category: 'biodiversity',
        title: {
          id: 'Penyu Sisik (Eretmochelys imbricata)',
          en: 'Hawksbill Sea Turtle (Eretmochelys imbricata)'
        },
        shortDesc: {
          id: 'Spesies penyu pemakan spons karang berstatus Kritis (Critically Endangered).',
          en: 'Critically Endangered sponge-foraging sea turtle vital to reef equilibrium.'
        },
        scientificName: 'Eretmochelys imbricata',
        iucnStatus: 'Critically Endangered (CR)',
        details: {
          id: 'Penyu sisik memiliki paruh runcing yang berguna memakan spons beracun di celah karang, mencegah spons mendominasi dan membunuh koral. Raja Ampat merupakan salah satu suaka peneluran dan penjelajahan terpenting bagi penyu sisik dan penyu hijau di Pasifik barat.',
          en: 'Hawksbill turtles utilize their pointed beaks to feed on corrosive sponges wedged in coral crevices, preventing sponges from suffocating fragile hard corals. Raja Ampat constitutes one of the most vital foraging and nesting sanctuaries in the Western Pacific.'
        },
        conservationTips: {
          id: [
            'Jaga jarak minimal 3 meter saat menjumpai penyu; jangan pernah menyentuh tempurungnya.',
            'Larang penggunaan sedotan dan kantong plastik sekali pakai yang mirip ubur-ubur makanan penyu.'
          ],
          en: [
            'Maintain at least 3 meters distance; never attempt to touch or ride turtles.',
            'Eradicate single-use plastics that turtles confuse with translucent jellyfish prey.'
          ]
        }
      },
      {
        id: 'hs-coral-richness',
        yaw: 155,
        pitch: -18,
        category: 'conservation',
        title: {
          id: '75% Spesies Karang Keras Dunia',
          en: '75% of the World’s Scleractinian Hard Corals'
        },
        shortDesc: {
          id: '553 spesies karang teridentifikasi di bentang laut Raja Ampat.',
          en: '553 validated coral species thrive across the Raja Ampat seascape.'
        },
        details: {
          id: 'Sebagai perbandingan, seluruh Laut Karibia hanya memiliki sekitar 65 spesies karang. Keanekaragaman genetika di Raja Ampat terbukti memiliki ketahanan (resilience) alami lebih tinggi terhadap fenomena pemutihan karang (bleaching) berkat sirkulasi air dingin di selat-selat dalam.',
          en: 'For context, the entire Caribbean basin contains roughly 65 coral species. Raja Ampat’s rich genetic pool demonstrates elevated thermal resilience against coral bleaching, aided by cooling deep-water upwellings through subterranean trenches.'
        },
        conservationTips: {
          id: [
            'Dukung transplantasi terumbu karang berbasis biologi reproduksi karang alami.',
            'Hindari menjatuhkan jangkar kapal di area terumbu karang (gunakan mooring buoy).'
          ],
          en: [
            'Support community-led coral propagation grounded in natural spawning cycles.',
            'Insist on using permanent public mooring buoys rather than dropping iron anchors.'
          ]
        }
      },
      {
        id: 'hs-school-fish',
        yaw: 180,
        pitch: 28,
        category: 'biodiversity',
        title: {
          id: 'Kawanan Ikan Karang (Anthias & Damselfish)',
          en: 'Schools of Reef Dwellers (Anthias & Damselfish)'
        },
        shortDesc: {
          id: 'Ribuan ikan oranye dan kuning yang menyaring zooplankton.',
          en: 'Thousands of vivid orange and golden anthias harvesting surface zooplankton.'
        },
        details: {
          id: 'Kawanan ikan anthias (Pseudanthias) bergerak serempak di atas puncak karang saat arus mengalir. Perilaku berkelompok (schooling) membingungkan predator seperti kerapu dan hiu sirip hitam, sekaligus memaksimalkan asupan makanan bagi ekosistem.',
          en: 'Anthias schools oscillate in dynamic synchronization over reef crests to catch drifting micro-plankton. Their synchronized swarms confound apex predators while cycling biomass through the trophic chain.'
        },
        conservationTips: {
          id: [
            'Jangan memberi makan ikan (fish feeding) karena merusak pola makan alami ekosistem.',
            'Patuhi peraturan kawasan bebas tangkap (No-Take Zones).'
          ],
          en: [
            'Never feed reef fish; artificial feeding disrupts feeding ecology and algae grazing.',
            'Adhere strictly to designated Marine Protected Area No-Take Zones.'
          ]
        }
      }
    ]
  },
  {
    id: 'scene-manta-sanctuary',
    order: 4,
    type: 'underwater',
    title: {
      id: 'Stasiun Pembersihan Pari Manta',
      en: 'Manta Sandy Cleaning Station'
    },
    locationName: {
      id: 'Manta Sandy, Selat Dampier',
      en: 'Manta Sandy Sanctuary, Dampier Strait'
    },
    subtitle: {
      id: 'Tarian Raksasa Samudra yang Anggun di Atas Karang',
      en: 'Graceful Oceanic Giants Soaring Over Cleaning Stations'
    },
    imagePath: mantaStationImg,
    initialYaw: 185,
    initialPitch: 5,
    fov: 75,
    durationSeconds: 55,
    narration: {
      id: 'Pemandangan luar biasa: sepasang pari manta raksasa dengan bentang sayap lebih dari 4 meter melayang tanpa suara di stasiun pembersihan. Di sini, ikan-ikan wrasse kecil membersihkan parasit dari kulit mereka. Pada tahun 2014, Raja Ampat mendeklarasikan diri sebagai Suaka Perlindungan Pari Manta pertama di Indonesia.',
      en: 'A sublime encounter: a pair of giant manta rays with four-meter wingspans hovering weightlessly over a coral cleaning station. Here, cleaner wrasses pick parasites from their skin. In 2014, Raja Ampat declared Indonesia’s very first sanctuary sanctuary for manta rays.'
    },
    actionPrompt: {
      id: 'Kembali ke Permukaan untuk Senja',
      en: 'Ascend for Golden Sunset',
      targetSceneId: 'scene-sunset-finale',
      actionType: 'surface'
    },
    hotspots: [
      {
        id: 'hs-manta-biology',
        yaw: 172,
        pitch: 12,
        category: 'biodiversity',
        title: {
          id: 'Pari Manta Samudra & Karang',
          en: 'Oceanic & Reef Manta Rays (Mobula birostris & alfredi)'
        },
        shortDesc: {
          id: 'Raksasa cerdas berotak terbesar di antara seluruh ikan berinsang.',
          en: 'Gentle ocean wanderers possessing the highest brain-to-body ratio of any fish.'
        },
        scientificName: 'Mobula birostris / Mobula alfredi',
        iucnStatus: 'Endangered (EN)',
        details: {
          id: 'Raja Ampat adalah satu dari segelintir lokasi di bumi tempat pari manta karang dan pari manta samudra hidup berdampingan. Pola totol hitam di perut setiap pari manta bersifat unik laksana sidik jari manusia, memungkinkan peneliti mengidentifikasi individu tanpa melukainya.',
          en: 'Raja Ampat is one of the rare places on the planet where both reef and pelagic oceanic manta rays overlap. The black spot markings on each manta’s belly are unique like human fingerprints, allowing non-invasive photo-ID tracking.'
        },
        conservationTips: {
          id: [
            'Tetap diam di batas batu mati (dead coral rubble line) saat mengamati manta.',
            'Jangan pernah berenang di atas manta atau menghalangi jalur nafas dan sayapnya.'
          ],
          en: [
            'Remain stationary behind designated rubble demarcations at cleaning stations.',
            'Never hover directly above mantas or block their flight paths.'
          ]
        }
      },
      {
        id: 'hs-cleaning-symbiosis',
        yaw: 198,
        pitch: -18,
        category: 'biodiversity',
        title: {
          id: 'Simbiosis Stasiun Pembersihan (Cleaning Station)',
          en: 'Mutualistic Cleaning Station Symbiosis'
        },
        shortDesc: {
          id: 'Kerja sama harmonis antara manta raksasa dan ikan pembersih kecil.',
          en: 'Mutualistic cooperation between giant rays and cleaner wrasses.'
        },
        details: {
          id: 'Pari manta memperlambat lajunya dan melayang diam di atas tonjolan karang tertentu. Puluhan ikan kepe-kepe dan wrasse kecil (Labroides dimidiatus) mendekat untuk memakan parasit dan jaringan kulit mati. Ini adalah contoh keharmonisan ekologis laut tanpa kekerasan.',
          en: 'Mantas enter a semi-trance state above specific coral bommies, allowing cleaner wrasses (Labroides dimidiatus) and butterflyfish to scour parasites and dead tissue. It is a stunning display of peaceful inter-species cooperation.'
        },
        conservationTips: {
          id: [
            'Dilarang menggunakan lampu kilat (strobe flash) fotografi yang dapat membutakan mata manta.',
            'Batasi waktu observasi kelompok maksimal 20 menit per rotasi penyelam.'
          ],
          en: [
            'Turn off direct strobe flashlights which disorient and scare feeding mantas.',
            'Limit observation duration to 20 minutes to reduce diver crowding.'
          ]
        }
      },
      {
        id: 'hs-manta-sanctuary-law',
        yaw: 225,
        pitch: -6,
        category: 'conservation',
        title: {
          id: 'Suaka Perlindungan Pari Manta Raja Ampat (Perda No. 9/2012)',
          en: 'Raja Ampat Manta Sanctuary (Regional By-law 9/2012)'
        },
        shortDesc: {
          id: 'Perlindungan hukum penuh 4.6 juta hektar bagi pari manta dan hiu.',
          en: 'Full legal sanctuary covering 4.6 million hectares for mantas and sharks.'
        },
        details: {
          id: 'Pemerintah Kabupaten Raja Ampat bersama masyarakat adat mengesahkan peraturan daerah pertama di Asia Tenggara yang melarang total perburuan, penangkapan, dan perdagangan seluruh spesies hiu dan pari manta di seluruh perairan seluas 4.6 juta hektar.',
          en: 'Raja Ampat Regency alongside indigenous tribal councils enacted Southeast Asia’s landmark municipal regulation prohibiting the hunting, capture, or trade of all shark and manta ray species across 4.6 million hectares.'
        },
        conservationTips: {
          id: [
            'Laporkan setiap indikasi perburuan liar insang pari manta kepada otoritas konservasi.',
            'Edukasi publik bahwa pari manta hidup bernilai ekonomi ribuan kali lipat dibanding manta mati.'
          ],
          en: [
            'Report illegal gill-plate trafficking to maritime enforcement authorities.',
            'Promote the reality that a living manta generates over $1M in eco-tourism over its lifespan.'
          ]
        }
      }
    ]
  },
  {
    id: 'scene-sunset-finale',
    order: 5,
    type: 'surface',
    title: {
      id: 'Senja Emas & Ikrar Kelestarian',
      en: 'Golden Sunset & Sustainability Pledge'
    },
    locationName: {
      id: 'Selat Dampier Menjelang Senja',
      en: 'Dampier Channel at Twilight'
    },
    subtitle: {
      id: 'Cahaya Keemasan di Atas Perahu & Janji Menjaga Samudra',
      en: 'Golden Glow Over the Boat & A Shared Promise to Protect'
    },
    imagePath: sunsetBoatImg,
    initialYaw: 180,
    initialPitch: 0,
    fov: 75,
    durationSeconds: 50,
    narration: {
      id: 'Saat matahari perlahan tenggelam di balik siluet tebing karst, langit Raja Ampat menyala dalam spektrum jingga, tembaga, dan ungu keemasan. Keindahan yang luar biasa ini adalah titipan generasi masa depan. Mari kita bawa pulang bukan hanya kenangan indah, tetapi komitmen teguh untuk menjaga kelestarian laut Nusantara.',
      en: 'As the sun dips behind the karst silhouettes, the Raja Ampat sky ignites in hues of amber, rose, and gold. This pristine sanctuary is a sacred trust for generations to come. Let us take home not just breathtaking memories, but a lifelong pledge to defend our oceans.'
    },
    actionPrompt: {
      id: 'Buat Ikrar Kelestarian Digital',
      en: 'Sign Digital Ocean Pledge',
      targetSceneId: 'pledge-modal',
      actionType: 'next'
    },
    hotspots: [
      {
        id: 'hs-future-stewardship',
        yaw: 180,
        pitch: -2,
        category: 'conservation',
        title: {
          id: 'Ikrar Pelindung Samudra Raja Ampat',
          en: 'Raja Ampat Ocean Guardian Pledge'
        },
        shortDesc: {
          id: 'Komitmen pribadi untuk mendukung konservasi laut berkelanjutan.',
          en: 'A personal covenant to practice regenerative marine travel.'
        },
        details: {
          id: 'Kelestarian Raja Ampat membutuhkan sinergi kita semua: menolak produk suvenir satwa laut, mengurangi jejak karbon, mendukung hak ulayat masyarakat adat Papua, dan menjadi suara bagi laut yang tak bisa berbicara.',
          en: 'Preserving Raja Ampat requires collective action: rejecting curio trade, diminishing carbon footprints, honoring Papuan indigenous customary rights, and giving voice to the silent blue world.'
        },
        conservationTips: {
          id: [
            'Bagikan pengalaman virtual ini untuk menumbuhkan kepedulian lingkungan global.',
            'Dukung yayasan konservasi lokal yang melatih penjaga laut muda Papua.'
          ],
          en: [
            'Share this virtual journey to foster global ocean conservation empathy.',
            'Support grassroots non-profits training Papuan youth as certified marine rangers.'
          ]
        }
      },
      {
        id: 'hs-indigenous-custody',
        yaw: 220,
        pitch: 10,
        category: 'culture',
        title: {
          id: 'Hak Ulayat & Kearifan Suku Maya Raja Ampat',
          en: 'Customary Tenures of Indigenous Maya Tribes'
        },
        shortDesc: {
          id: 'Hubungan spiritual mendalam antara masyarakat adat dan samudra.',
          en: 'Deep spiritual bond binding Papuan coastal custodians with the sea.'
        },
        details: {
          id: 'Bagi masyarakat adat Papua di Raja Ampat, laut bukan sekadar sumber mata pencaharian, melainkan "ibu yang memberi napas kehidupan". Tradisi leluhur mengajarkan bahwa mengambil lebih dari yang dibutuhkan akan mengundang ketidakseimbangan alam semesta.',
          en: 'To the indigenous peoples of Raja Ampat, the sea is not merely an economic resource, but "a mother that gives life breath." Ancestral philosophy dictates that taking more than one needs unbalances the cosmic web of life.'
        },
        conservationTips: {
          id: [
            'Minta izin adat secara santun saat memasuki perairan sakral ulayat.',
            'Beli cinderamata anyaman noken dan produk organik langsung dari pengrajin lokal.'
          ],
          en: [
            'Seek customary permission when entering sacred ancestral marine territory.',
            'Purchase authentic handwoven Noken bags directly from local artisan women.'
          ]
        }
      },
      {
        id: 'hs-sustainable-tourism',
        yaw: 145,
        pitch: 5,
        category: 'conservation',
        title: {
          id: 'Pariwisata Berkelanjutan & Wisata Bertanggung Jawab',
          en: 'Regenerative Tourism & Low-Impact Travel'
        },
        shortDesc: {
          id: 'Pariwisata berbasis pelestarian ekologi dan keadilan sosial.',
          en: 'Tourism designed around ecological regeneration and local prosperity.'
        },
        details: {
          id: 'Pemerintah membatasi kuota kunjungan kapal pesiar liveaboard dan memberlakukan tarif masuk kartu jasa lingkungan (TLJ). Dana ini dialokasikan langsung untuk patroli laut harian, fasilitas air bersih pulau terpencil, dan beasiswa anak kepulauan.',
          en: 'Authorities enforce strict liveaboard entry quotas and mandatory Environmental Tariffs (TLJ). These funds directly finance 24/7 marine patrol boats, clean desalination plants, and educational scholarships for island youth.'
        },
        conservationTips: {
          id: [
            'Pilihlah homestay keluarga lokal daripada resor multinasional eksklusif.',
            'Pilih operator selam yang memiliki sertifikasi Green Fins internasional.'
          ],
          en: [
            'Opt for locally-run community homestays over detached private luxury resorts.',
            'Choose dive operators certified with international Green Fins eco-standards.'
          ]
        }
      }
    ]
  }
];
