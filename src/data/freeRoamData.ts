import { FreeRoamLocation, InspectableEntity } from '../types/tour';

export const FREE_ROAM_LOCATIONS: FreeRoamLocation[] = [
  {
    id: 'village_jetty',
    name: {
      id: 'Dermaga Kayu & Desa Adat Arborek',
      en: 'Arborek Wooden Jetty & Village'
    },
    description: {
      id: 'Dermaga kayu ulin panjang di atas laut toska dengan perahu tradisional bersandar.',
      en: 'Long ironwood pier stretching over crystalline turquoise water with docked longboats.'
    },
    position: [0, 2.2, 50],
    state: 'walking',
    icon: 'Anchor'
  },
  {
    id: 'beach_arborek',
    name: {
      id: 'Pantai Pasir Putih & Hutan Kelapa',
      en: 'White Sand Beach & Coconut Grove'
    },
    description: {
      id: 'Garis pantai berpasir putih halus dengan pohon kelapa melambai dan kepiting kelapa.',
      en: 'Powder-white sand beach fringed by swaying coconut palms and coconut crabs.'
    },
    position: [-55, 1.2, 35],
    state: 'walking',
    icon: 'Palmtree'
  },
  {
    id: 'pianemo_stairs',
    name: {
      id: 'Puncak Gardu Pandang Karst Pianemo',
      en: 'Pianemo Karst Observation Peak'
    },
    description: {
      id: 'Gardu pandang kayu di puncak bukit karst menghadap teluk laguna pulau bintang.',
      en: 'Wooden observation deck atop limestone karst overlooking the iconic star lagoon.'
    },
    position: [-95, 26, -55],
    state: 'walking',
    icon: 'Mountain'
  },
  {
    id: 'coral_garden',
    name: {
      id: 'Spot Snorkeling Taman Karang Sawandarek',
      en: 'Sawandarek Coral Garden Snorkel'
    },
    description: {
      id: 'Taman karang dangkal penuh koral warna-warni, kima raksasa, dan penyu berenang.',
      en: 'Shallow flourishing coral reef rich in table corals, giant clams, and sea turtles.'
    },
    position: [45, -4.5, 10],
    state: 'diving',
    icon: 'Waves'
  },
  {
    id: 'manta_sandy',
    name: {
      id: 'Palung Suaka Pari Manta Sandy',
      en: 'Manta Sandy Deep Sanctuary'
    },
    description: {
      id: 'Stasiun pembersihan alami di kedalaman 14 meter tempat pari manta raksasa menari.',
      en: 'Natural cleaning station 14m deep where giant oceanic manta rays soar peacefully.'
    },
    position: [95, -12, 85],
    state: 'diving',
    icon: 'Fish'
  },
  {
    id: 'karst_cave',
    name: {
      id: 'Gua Karst Laut Prasejarah',
      en: 'Prehistoric Marine Karst Cave'
    },
    description: {
      id: 'Gua batuan kapur dengan stalaktit menetes ke laguna zamrud yang tenang.',
      en: 'Limestone cavern with ancient stalactites descending into a serene emerald lagoon.'
    },
    position: [-110, 1.8, 90],
    state: 'walking',
    icon: 'Compass'
  }
];

export const INSPECTABLE_ENTITIES: InspectableEntity[] = [
  {
    id: 'manta_ray_giant',
    name: {
      id: 'Pari Manta Samudra (Oceanic Manta)',
      en: 'Giant Oceanic Manta Ray'
    },
    scientificName: 'Mobula birostris',
    category: 'biodiversity',
    iucnStatus: 'Endangered (EN)',
    description: {
      id: 'Ikan pari terbesar di dunia dengan bentang sayap mencapai 7 meter. Mereka menyaring zooplankton menggunakan plat insangnya dan memiliki rasio otak-terhadap-tubuh terbesar di antara semua ikan.',
      en: 'The largest ray in the world with wingspans exceeding 7 meters. They filter-feed on microscopic zooplankton and possess the largest brain-to-body ratio of any fish.'
    },
    funFact: {
      id: 'Setiap pari manta memiliki pola totol hitam di perutnya yang unik seumur hidup, seperti sidik jari manusia.',
      en: 'Each manta has a unique spot pattern on its ventral belly that remains unchanged throughout its entire life, like a human fingerprint.'
    },
    conservationNote: {
      id: 'Raja Ampat dilindungi oleh Perda No. 9/2012 sebagai Suaka Hiu dan Pari Manta pertama di Indonesia seluas 4,6 juta hektar.',
      en: 'Protected under Regional By-law No. 9/2012, making Raja Ampat Indonesia’s first full Shark and Manta Sanctuary across 4.6 million hectares.'
    },
    position: [90, -11, 80]
  },
  {
    id: 'hawksbill_turtle',
    name: {
      id: 'Penyu Sisik (Hawksbill Turtle)',
      en: 'Hawksbill Sea Turtle'
    },
    scientificName: 'Eretmochelys imbricata',
    category: 'biodiversity',
    iucnStatus: 'Critically Endangered (CR)',
    description: {
      id: 'Penyu laut bercangkang indah dengan paruh melengkung tajam. Makanan utamanya adalah spons beracun yang jika dibiarkan dapat membunuh terumbu karang.',
      en: 'Critically endangered marine turtle possessing a raptor-like beak, specialized in foraging corrosive sea sponges that would otherwise overgrow live corals.'
    },
    funFact: {
      id: 'Penyu sisik dapat menahan napas di bawah air selama lebih dari 40 menit saat beristirahat di sela batu karang.',
      en: 'Hawksbill turtles can hold their breath underwater for over 40 minutes while resting peacefully within coral ledges.'
    },
    conservationNote: {
      id: 'Jaga jarak minimal 3 meter dan jangan pernah memegang karapasnya untuk mencegah penyu panik dan stres.',
      en: 'Maintain a 3-meter minimum perimeter and never touch their carapace to prevent capture panic.'
    },
    position: [38, -3.5, 12]
  },
  {
    id: 'blacktip_shark',
    name: {
      id: 'Hiu Karang Sirip Hitam',
      en: 'Blacktip Reef Shark'
    },
    scientificName: 'Carcharhinus melanopterus',
    category: 'biodiversity',
    iucnStatus: 'Vulnerable (VU)',
    description: {
      id: 'Predator puncak terumbu karang yang pemalu dan anggun dengan ujung sirip berwarna hitam pekat. Hiu ini menjaga populasi ikan karang tetap sehat dan seimbang.',
      en: 'Graceful apex predator of the shallow reef identifiable by bold black tips on its fins. Essential for maintaining genetic vigor across reef fish populations.'
    },
    funFact: {
      id: 'Anak hiu sirip hitam menghabiskan tahun pertamanya di perairan dangkal hutan mangrove yang aman dari pemangsa besar.',
      en: 'Blacktip pups spend their juvenile years sheltered inside shallow mangrove nursery shallows, safe from larger predators.'
    },
    conservationNote: {
      id: 'Hiu hidup menghasilkan nilai ekonomi wisata hingga 1,2 juta dolar AS selama hidupnya, jauh lebih tinggi dibanding dagingnya.',
      en: 'A living reef shark generates upwards of $1.2M USD in ecotourism over its lifetime, vastly surpassing the fleeting value of its fin.'
    },
    position: [70, -7, 45]
  },
  {
    id: 'cendrawasih_bird',
    name: {
      id: 'Burung Cendrawasih Merah',
      en: 'Red Bird-of-Paradise'
    },
    scientificName: 'Paradisaea rubra',
    category: 'biodiversity',
    iucnStatus: 'Near Threatened (NT)',
    description: {
      id: 'Burung surga endemik kepulauan Waigeo dan Batanta dengan bulu ekor spiral meliuk warna merah menyala. Burung jantan menari di kanopi pohon saat fajar menyingsing.',
      en: 'Endemic bird-of-paradise unique to Waigeo and Batanta islands, famous for long crimson flank plumes and spiraled tail wires used in elaborate morning canopy courtship dances.'
    },
    funFact: {
      id: 'Masyarakat adat Papua menganggap burung ini titisan roh penjaga hutan dan pantang diburu sembarangan.',
      en: 'Indigenous Papuan clans revere the bird as sacred forest messengers, and hunting them outside customary rituals is strictly taboo.'
    },
    conservationNote: {
      id: 'Habitat hutannya dilindungi dalam Kawasan Cagar Alam Pegunungan Waigeo Barat.',
      en: 'Its primary rainforest habitat is preserved within the West Waigeo Mountain Strict Nature Reserve.'
    },
    position: [-85, 18, -40]
  },
  {
    id: 'coconut_crab',
    name: {
      id: 'Kepiting Kelapa (Ketam Kenari)',
      en: 'Coconut Crab (Birgus latro)'
    },
    scientificName: 'Birgus latro',
    category: 'biodiversity',
    iucnStatus: 'Vulnerable (VU)',
    description: {
      id: 'Arthropoda darat terbesar di muka bumi yang mampu membelah buah kelapa dengan capitnya yang memiliki kekuatan cengkeram setara gigitan singa.',
      en: 'The largest terrestrial arthropod on Earth, capable of cracking open solid coconuts using claws with a pinch force comparable to a lion bite.'
    },
    funFact: {
      id: 'Kepiting kelapa tidak bisa berenang saat dewasa dan bernapas menggunakan organ paru-paru brankiostegal khusus.',
      en: 'Adult coconut crabs cannot swim and would drown in deep water; they breathe atmospheric oxygen through specialized branchiostegal lungs.'
    },
    conservationNote: {
      id: 'Warga desa Arborek menerapkan aturan adat melarang penangkapan kepiting betina yang sedang membawa telur.',
      en: 'Arborek village enforces customary rules prohibiting the harvest of egg-bearing female crabs.'
    },
    position: [-62, 1.4, 28]
  },
  {
    id: 'giant_clam',
    name: {
      id: 'Kima Raksasa (Giant Clam)',
      en: 'Giant Clam (Tridacna gigas)'
    },
    scientificName: 'Tridacna gigas',
    category: 'biodiversity',
    iucnStatus: 'Vulnerable (VU)',
    description: {
      id: 'Moluska bivalvia terbesar yang dapat hidup lebih dari 100 tahun dan memiliki mantel warna-warni berpendar yang memelihara alga simbiotik zooxanthellae.',
      en: 'The largest marine bivalve, living over a century with iridescent mantle tissue cultivating symbiotic photosynthetic zooxanthellae.'
    },
    funFact: {
      id: 'Satu ekor kima raksasa dewasa dapat menyaring ribuan liter air laut per hari, bertindak sebagai filter pembersih alami terumbu karang.',
      en: 'A mature giant clam filters thousands of liters of seawater daily, functioning as a vital bio-purifier for surrounding coral beds.'
    },
    conservationNote: {
      id: 'Masyarakat Kampung Yenbuba menjaga suaka kima dengan patroli rutin sukarela.',
      en: 'Yenbuba community elders protect dedicated giant clam reserves with volunteer marine patrols.'
    },
    position: [28, -2.8, -5]
  },
  {
    id: 'wooden_longboat',
    name: {
      id: 'Perahu Longboat Tradisional Papua',
      en: 'Papuan Traditional Longboat'
    },
    category: 'culture',
    description: {
      id: 'Perahu kayu khas pesisir Raja Ampat yang dibuat dengan memahat kayu bulat utuh dan diperkuat rangka kayu besi. Kendaraan utama antarpulau sejak zaman nenek moyang.',
      en: 'Traditional dugout wooden vessel reinforced with hardwood ribs, serving as the essential island-hopping lifeline of indigenous Papuan seafaring clans.'
    },
    funFact: {
      id: 'Navigasi tradisional menggunakan pengamatan arah bintang, riak gelombang selat, dan perilaku kawanan lumba-lumba penuntun.',
      en: 'Navigators relied on constellations, wave harmonics through narrow straits, and friendly dolphin pods leading boats through reefs.'
    },
    conservationNote: {
      id: 'Ekowisata bahari Raja Ampat memberdayakan kapten perahu lokal warga kampung untuk mengemudikan perahu wisatawan.',
      en: 'Responsible ecotourism prioritizes hiring indigenous boat captains, returning economic benefits directly to village families.'
    },
    position: [-5, 0.4, 62]
  },
  {
    id: 'honai_stilt_house',
    name: {
      id: 'Rumah Panggung Adat Pesisir',
      en: 'Coastal Indigenous Stilt House'
    },
    category: 'culture',
    description: {
      id: 'Rumah kayu panggung beratap daun sagu atau rumbia yang didirikan di atas pasir pantai. Sirkulasi udaranya menjaga suhu dalam rumah tetap sejuk alami.',
      en: 'Traditional stilt home crafted from mangrove timber and thatched sago fronds, naturally elevated above tide surges with passive natural ventilation.'
    },
    funFact: {
      id: 'Tiang-tiang kayu rumah panggung pesisir ditanam tanpa paku logam, melainkan menggunakan pasak kayu dan ikatan tali rotan hutan.',
      en: 'Structural pillars are bound without iron nails, using interlocking timber dowels and supple jungle rattan cordage.'
    },
    conservationNote: {
      id: 'Menginap di homestay tradisional milik warga lokal langsung menyalurkan 100% pendapatan kepada masyarakat adat setempat.',
      en: 'Staying in locally-owned homestays injects 100% of accommodation expenditure directly into the host village economy.'
    },
    position: [-25, 2.8, 85]
  },
  {
    id: 'pianemo_karst_stairs',
    name: {
      id: 'Tangga Kayu Konservasi Pianemo',
      en: 'Pianemo Eco-Timber Stairway'
    },
    category: 'geology',
    description: {
      id: 'Jalur 320 anak tangga kayu ulin yang dibangun di atas tebing karst curam untuk melindungi vegetasi dan batu kapur purba dari erosi langkah kaki wisatawan.',
      en: 'A 320-step ironwood boardwalk ascending steep karst cliffs, engineered to protect delicate prehistoric limestone and endemic orchids from trail erosion.'
    },
    funFact: {
      id: 'Tangga ini dibangun sepenuhnya secara manual oleh warga lokal tanpa alat berat demi menjaga keutuhan ekologi hutan karst.',
      en: 'Constructed by hand without heavy machinery by local craftsmen to safeguard the pristine cliff ecosystem.'
    },
    conservationNote: {
      id: 'Tetap berada di atas jalur kayu dan dilarang keras melompat ke formasi karst rapuh di sekelilingnya.',
      en: 'Stay strictly on timber walkways to protect brittle fossilized coral rock from fracturing.'
    },
    position: [-85, 12, -45]
  },
  {
    id: 'tourist_captain_markus',
    name: {
      id: 'Kapten Markus (Pemandu & Tetua Bahari Arborek)',
      en: 'Captain Markus (Local Boat Captain & Guide)'
    },
    category: 'culture',
    description: {
      id: 'Tetua perahu adat dari Kampung Arborek yang telah mengarungi selat Raja Ampat selama lebih dari 30 tahun. Beliau memandu para wisatawan dengan pemahaman mendalam tentang arus laut dan tradisi leluhur.',
      en: 'Respected elder boat captain from Arborek Village who has navigated Raja Ampat’s straits for over three decades, guiding travelers with generational oceanic wisdom.'
    },
    funFact: {
      id: 'Kapten Markus dapat memperkirakan lokasi kemunculan pari manta hanya dengan mengamati pola riak air dan arah angin subuh.',
      en: 'Captain Markus can predict manta ray surfacing locations by reading water ripples and dawn wind currents.'
    },
    conservationNote: {
      id: 'Sebagai penjaga laut adat (Pokmaswas), beliau rutin berpatroli memastikan tidak ada kapal yang membuang jangkar di atas karang.',
      en: 'As a community marine guardian, he routinely patrols to ensure no visiting vessels drop anchor onto delicate living coral.'
    },
    position: [2.5, 2.2, 58]
  },
  {
    id: 'tourist_maya_photographer',
    name: {
      id: 'Maya (Fotografer Ekowisata)',
      en: 'Maya (Conservation Photojournalist)'
    },
    category: 'culture',
    description: {
      id: 'Wisatawan dan fotografer konservasi yang sedang mengabadikan keindahan pohon kelapa, burung cendrawasih, dan kepiting kelapa di pesisir pantai Arborek.',
      en: 'Traveler and conservation photographer documenting coastal coconut groves, birds-of-paradise, and coconut crabs along Arborek beach.'
    },
    funFact: {
      id: 'Kamera yang digunakannya dilengkapi housing tahan air untuk memotret transisi setengah atas air dan setengah bawah laut (split-shot).',
      en: 'Her camera utilizes a specialized dome port to capture split-level shots showing both karst peaks above and coral gardens below.'
    },
    conservationNote: {
      id: 'Selalu menjaga jarak etis saat memotret satwa liar dan tidak pernah menggunakan flash langsung pada hewan malam.',
      en: 'Practices ethical wildlife photography, maintaining distance and never firing direct strobe flash at nocturnal fauna.'
    },
    position: [-52, 1.4, 40]
  },
  {
    id: 'tourist_snorkelers_jetty',
    name: {
      id: 'Sarah & Alex (Wisatawan Snorkeling)',
      en: 'Sarah & Alex (Eco-Snorkelers)'
    },
    category: 'biodiversity',
    description: {
      id: 'Sepasang wisatawan yang sedang beristirahat di tepi dermaga kayu dengan masker selam dan kaki bersirip setelah snorkeling di taman karang.',
      en: 'A pair of eco-conscious snorkelers resting on the jetty edge with mask and fins after an exhilarating swim over the reef.'
    },
    funFact: {
      id: 'Mereka baru saja melihat kawanan ikan badut (clownfish) dan penyu sisik muda yang berenang tepat di bawah dermaga kayu.',
      en: 'They just encountered a family of clownfish and a juvenile hawksbill turtle foraging right beneath the wooden pilings.'
    },
    conservationNote: {
      id: 'Mereka hanya menggunakan tabir surya berbahan dasar zinc alami tanpa oxybenzone yang ramah bagi kelestarian karang.',
      en: 'They exclusively use zinc-based mineral sunblock free from reef-bleaching oxybenzone and octinoxate.'
    },
    position: [-2.2, 2.2, 72]
  },
  {
    id: 'tourist_hikers_pianemo',
    name: {
      id: 'David & Rina (Wisatawan di Puncak Pianemo)',
      en: 'David & Rina (Pianemo Summit Hikers)'
    },
    category: 'geology',
    description: {
      id: 'Pendaki yang berhasil menaiki 320 anak tangga kayu menuju gardu pandang tertinggi Pianemo, menikmati panorama gugusan pulau karst zamrud.',
      en: 'Hikers who ascended the 320 eco-timber steps to Pianemo’s highest viewpoint, admiring the world-famous emerald karst lagoon.'
    },
    funFact: {
      id: 'Pianemo dijuluki "Mini Wayag" karena menyajikan gugusan pulau karst yang serupa namun lebih mudah diakses melalui jalur tangga konservasi.',
      en: 'Pianemo is fondly called "Mini Wayag" for its resembling karst towers that are accessible via community-built timber stairways.'
    },
    conservationNote: {
      id: 'Membawa kembali botol minum guna ulang dan tidak meninggalkan sampah plastik sekecil apa pun di puncak karst.',
      en: 'They carry reusable hydration flasks and practice zero-waste Leave No Trace hiking across the karst peaks.'
    },
    position: [-93, 26.2, -54]
  }
];
