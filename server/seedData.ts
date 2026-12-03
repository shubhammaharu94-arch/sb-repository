import type { EmailDispatchLog, Review, SeatTemplate, StoreData } from './types.ts';

function buildVaultSeatTemplate(): SeatTemplate[] {
  const seats: SeatTemplate[] = [];
  // Promenade Floor (Rows A & B, closer to central lantern ring)
  for (let i = 1; i <= 8; i++) {
    seats.push({
      id: `A${i}`,
      row: 'A',
      number: i,
      zone: 'Promenade Floor',
      pricePence: 6800,
      x: 110 + (i - 1) * 78,
      y: 165,
      sightlineNote: 'Stage-side oak bench · Actors pass within arm’s reach',
    });
  }
  for (let i = 1; i <= 8; i++) {
    seats.push({
      id: `B${i}`,
      row: 'B',
      number: i,
      zone: 'Promenade Floor',
      pricePence: 6200,
      x: 110 + (i - 1) * 78,
      y: 235,
      sightlineNote: 'Inner brick arch · Direct acoustic resonance',
    });
  }
  // Gallery Banquet (Row C, candlelit tables)
  for (let i = 1; i <= 8; i++) {
    seats.push({
      id: `C${i}`,
      row: 'C',
      number: i,
      zone: 'Gallery Banquet',
      pricePence: 8400,
      x: 110 + (i - 1) * 78,
      y: 315,
      sightlineNote: 'Candlelit oak table · Includes mulled cordial & programme',
    });
  }
  // Mezzanine Boxes (Left & Right Alcoves)
  for (let i = 1; i <= 4; i++) {
    seats.push({
      id: `ML${i}`,
      row: 'ML',
      number: i,
      zone: 'Mezzanine Box',
      pricePence: 9200,
      x: 42,
      y: 155 + (i - 1) * 65,
      sightlineNote: 'Elevated West Arch Box · Panoramic view of vault',
    });
  }
  for (let i = 1; i <= 4; i++) {
    seats.push({
      id: `MR${i}`,
      row: 'MR',
      number: i,
      zone: 'Mezzanine Box',
      pricePence: 9200,
      x: 726,
      y: 155 + (i - 1) * 65,
      sightlineNote: 'Elevated East Arch Box · Private brass lantern table',
    });
  }
  // Step-Free Access Bays
  for (let i = 1; i <= 4; i++) {
    seats.push({
      id: `SF${i}`,
      row: 'SF',
      number: i,
      zone: 'Step-Free Bay',
      pricePence: 5400,
      x: 266 + (i - 1) * 78,
      y: 390,
      sightlineNote: 'Level stone entry · Companion seat adjacent, full sightline',
      accessible: true,
    });
  }
  return seats;
}

function buildRoundSeatTemplate(basePrice: number): SeatTemplate[] {
  const seats: SeatTemplate[] = [];
  // Inner Ring (8 seats in circle around central stage)
  const centerX = 400;
  const centerY = 235;
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    seats.push({
      id: `R1-${i + 1}`,
      row: 'R1',
      number: i + 1,
      zone: 'Promenade Floor',
      pricePence: basePrice + 1400,
      x: Math.round(centerX + Math.cos(angle) * 145),
      y: Math.round(centerY + Math.sin(angle) * 115),
      sightlineNote: 'First ring in-the-round · Intimate 360-degree staging',
    });
  }
  // Outer Conservatory / Gallery Ring (14 seats)
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2 - Math.PI / 2;
    seats.push({
      id: `R2-${i + 1}`,
      row: 'R2',
      number: i + 1,
      zone: 'Gallery Banquet',
      pricePence: basePrice,
      x: Math.round(centerX + Math.cos(angle) * 235),
      y: Math.round(centerY + Math.sin(angle) * 170),
      sightlineNote: 'Outer conservatory tier · Unobstructed elevated chairs',
    });
  }
  // Step-Free Bays (4 seats)
  for (let i = 1; i <= 4; i++) {
    seats.push({
      id: `SF${i}`,
      row: 'SF',
      number: i,
      zone: 'Step-Free Bay',
      pricePence: basePrice - 800,
      x: 42 + (i > 2 ? 680 : 0),
      y: i % 2 === 1 ? 195 : 275,
      sightlineNote: 'Step-free conservatory promenade · Companion chair included',
      accessible: true,
    });
  }
  return seats;
}

export function createSeedData(): StoreData {
  const vaultSeats = buildVaultSeatTemplate();
  const kewSeats = buildRoundSeatTemplate(5800);
  const cryptSeats = buildVaultSeatTemplate().map((s) => ({
    ...s,
    pricePence: Math.max(4600, s.pricePence - 600),
  }));
  const waterlooSeats = buildVaultSeatTemplate().map((s) => ({
    ...s,
    pricePence: Math.max(4800, s.pricePence - 400),
  }));
  const syonSeats = buildVaultSeatTemplate().map((s) => ({
    ...s,
    pricePence: s.pricePence + 1200,
  }));

  const shows: StoreData['shows'] = [
    {
      id: 'shadwell-lanterns',
      slug: 'the-shadwell-lanterns',
      title: 'The Shadwell Lanterns',
      subtitle: 'A Victorian Docklands Ghost Play in Three Subterranean Chambers',
      venueName: 'Wapping Hydraulic Vaults',
      venueAddress: '14 Wapping Wall, London',
      postcode: 'E1W 3SG',
      district: 'East London',
      format: 'Promenade Labyrinth',
      durationMinutes: 105,
      ageGuidance: '14+',
      director: 'Harriet Aldridge',
      playwright: 'Callum MacLeod',
      synopsis:
        'Descending beneath the Victorian pumping station in Wapping, audiences carry brass storm lanterns through three echoing brick vaults to piece together the disappearance of the 1884 Thames lightermen.',
      immersionNotes:
        'Wear flat, weatherproof shoes. Audience members may remain seated in the main vault or follow individual performers into side chambers.',
      secretEntryCue: 'Knock thrice on the riveted iron postern beside Shadwell Basin',
      basePricePence: 5400,
      maxPricePence: 9200,
      imagePath: '/src/assets/images/hero_shadwell_vaults_1796330805700.jpg',
      criticQuote: {
        text: 'London site-specific theatre at its most tactile and haunting; you smell the river mist in every syllable.',
        source: 'The Stage',
        stars: 5,
      },
      seatTemplate: vaultSeats,
    },
    {
      id: 'kew-glasshouse',
      slug: 'glasshouse-at-kew-after-dark',
      title: 'Glasshouse at Kew After Dark',
      subtitle: 'Botanical Chamber Drama Beneath Iron & Fern',
      venueName: 'Richmond Botanical Conservatory',
      venueAddress: 'Kew Green West Gate, London',
      postcode: 'TW9 3AB',
      district: 'West London',
      format: 'In-the-Round Acoustic',
      durationMinutes: 90,
      ageGuidance: '12+',
      director: 'Nadia Okafor',
      playwright: 'Dr. Eleanor Vance',
      synopsis:
        'Staged after public closing hours amid giant tree ferns and warm mist, an eighteenth-century plant collector confronts her archivist over stolen orchid ledgers and the price of empire.',
      immersionNotes:
        'Staged in the round with live cello and glass harmonica. Warm conservatory climate (18°C); coat check provided at the gatehouse.',
      secretEntryCue: 'Present your pass at the Lion Gate Brass Lantern from 19:15',
      basePricePence: 5000,
      maxPricePence: 7200,
      imagePath: '/src/assets/images/show_kew_glasshouse_1796330807034.jpg',
      criticQuote: {
        text: 'Acoustic intimacy framed by cast-iron filigree and living foliage. An unforgettable London evening.',
        source: 'Time Out London',
        stars: 5,
      },
      seatTemplate: kewSeats,
    },
    {
      id: 'clerkenwell-clockmaker',
      slug: 'the-clerkenwell-clockmaker',
      title: 'The Clerkenwell Clockmaker',
      subtitle: 'An Interactive Horological Mystery in St John’s Crypt',
      venueName: 'St John’s Priory Crypt',
      venueAddress: 'St John’s Square, Clerkenwell, London',
      postcode: 'EC1V 4JJ',
      district: 'Central',
      format: 'Promenade Labyrinth',
      durationMinutes: 95,
      ageGuidance: '12+',
      director: 'Thomas Pendelton',
      playwright: 'Freya Lindholm',
      synopsis:
        'Inside a twelfth-century stone crypt in London’s historic watchmaking quarter, forty guests examine working brass escapements and ciphered guild ledgers to stop a rigged Admiralty chronometer trial.',
      immersionNotes:
        'Hands-on tactile props at every workbench. Step-free lift access available from St John’s Passage.',
      secretEntryCue: 'Follow the ticking brass plaque beneath the Priory Archway',
      basePricePence: 4800,
      maxPricePence: 8600,
      imagePath: '/src/assets/images/show_clerkenwell_crypt_1796330806198.jpg',
      criticQuote: {
        text: 'Clever, humane, and deeply rooted in Clerkenwell’s craft heritage. You leave feeling you helped wind history.',
        source: 'Evening Standard',
        stars: 4,
      },
      seatTemplate: cryptSeats,
    },
    {
      id: 'waterloo-letters',
      slug: 'letters-from-waterloo-bridge',
      title: 'Letters from Waterloo Bridge',
      subtitle: 'A 1943 Thameside Nocturne for Thirty-Six Listeners',
      venueName: 'Southbank River Arch IV',
      venueAddress: 'Belvedere Underpass, Southbank, London',
      postcode: 'SE1 8XX',
      district: 'Southbank',
      format: 'Site-Specific Nocturne',
      durationMinutes: 85,
      ageGuidance: '14+',
      director: 'Maeve Gallagher',
      playwright: 'Julian Ashworth',
      synopsis:
        'Beneath the granite curve of Waterloo Bridge, two actors and a solo clarinettist trace unsent wartime letters recovered from a Thames foreshore trunk as river boats glide past the arch.',
      immersionNotes:
        'Sheltered stone archway open to river air on the north side; woollen blankets and hot spiced apple tea at each seat.',
      secretEntryCue: 'Descend the stone steps opposite the National Theatre river terrace',
      basePricePence: 5000,
      maxPricePence: 8800,
      imagePath: '/src/assets/images/show_waterloo_bridge_1796330807502.jpg',
      criticQuote: {
        text: 'Few plays in London let the Thames itself become a supporting actor with such aching restraint.',
        source: 'WhatsOnStage',
        stars: 5,
      },
      seatTemplate: waterlooSeats,
    },
    {
      id: 'syon-masque',
      slug: 'a-winter-masque-at-syon',
      title: 'A Winter Masque at Syon',
      subtitle: 'Candlelit Banquet Drama & Chamber Polyphony',
      venueName: 'Syon Great Conservatory',
      venueAddress: 'Syon Park, Brentford, London',
      postcode: 'TW8 8JF',
      district: 'West London',
      format: 'Candlelit Dining & Mystery',
      durationMinutes: 130,
      ageGuidance: '16+',
      director: 'Sebastian Sterling',
      playwright: 'Camille Beaumont',
      synopsis:
        'Seated along long oak refectory tables illuminated solely by three hundred beeswax tapers, guests dine on a seasonal three-course supper while a Jacobean succession intrigue unfolds between courses.',
      immersionNotes:
        'Gallery Banquet tickets include seasonal three-course supper (vegan & gluten-free menus supported via booking notes).',
      secretEntryCue: 'Carriage drive lantern gate opens 30 minutes before curfew',
      basePricePence: 6600,
      maxPricePence: 10400,
      imagePath: '/src/assets/images/show_syon_masque_1796330807410.jpg',
      criticQuote: {
        text: 'Sumptuous, witty, and genuinely theatrical dining without a trace of gimmickry.',
        source: 'The Observer',
        stars: 5,
      },
      seatTemplate: syonSeats,
    },
  ];

  const performances: StoreData['performances'] = [
    // December 2026 & January 2027 live London calendar
    {
      id: 'perf-shadwell-1205-1930',
      showId: 'shadwell-lanterns',
      date: '2026-12-05',
      time: '19:30',
      doorsOpen: '19:00',
      bookedSeatIds: ['A1', 'A2', 'A3', 'A4', 'B2', 'B3', 'C1', 'C2', 'C3', 'C4', 'ML1', 'ML2'],
      castLead: 'Imogen Rhys & David Troughton',
      specialNote: 'Post-show Q&A with Lighting Designer',
    },
    {
      id: 'perf-shadwell-1208-2000',
      showId: 'shadwell-lanterns',
      date: '2026-12-08',
      time: '20:00',
      doorsOpen: '19:30',
      bookedSeatIds: ['A4', 'A5', 'B4', 'B5', 'C5', 'C6', 'MR1', 'MR2'],
      castLead: 'Imogen Rhys & David Troughton',
    },
    {
      id: 'perf-shadwell-1212-1930',
      showId: 'shadwell-lanterns',
      date: '2026-12-12',
      time: '19:30',
      doorsOpen: '19:00',
      bookedSeatIds: [
        'A1','A2','A3','A4','A5','A6','A7','A8',
        'B1','B2','B3','B4','B5','B6','B7','B8',
        'C1','C2','C3','C4','C5','C6','C7','C8',
        'ML1','ML2','ML3','MR1','MR2','MR3','SF1','SF2'
      ],
      castLead: 'Imogen Rhys & David Troughton',
      specialNote: 'Saturday Gala Candlelight Performance',
    },
    {
      id: 'perf-shadwell-1219-1930',
      showId: 'shadwell-lanterns',
      date: '2026-12-19',
      time: '19:30',
      doorsOpen: '19:00',
      bookedSeatIds: ['A2', 'A3', 'C1', 'C2', 'SF1'],
      castLead: 'Imogen Rhys & David Troughton',
    },
    {
      id: 'perf-kew-1206-1830',
      showId: 'kew-glasshouse',
      date: '2026-12-06',
      time: '18:30',
      doorsOpen: '18:00',
      bookedSeatIds: ['R1-1', 'R1-2', 'R1-3', 'R1-4', 'R2-1', 'R2-2', 'R2-8', 'R2-9'],
      castLead: 'Zara Mensah & Claire Foy-Whitaker',
      specialNote: 'Sunday Twilight Acoustic Matinee',
    },
    {
      id: 'perf-kew-1211-1930',
      showId: 'kew-glasshouse',
      date: '2026-12-11',
      time: '19:30',
      doorsOpen: '19:00',
      bookedSeatIds: ['R1-5', 'R1-6', 'R2-3', 'R2-4', 'R2-5', 'SF1'],
      castLead: 'Zara Mensah & Claire Foy-Whitaker',
    },
    {
      id: 'perf-kew-1218-1930',
      showId: 'kew-glasshouse',
      date: '2026-12-18',
      time: '19:30',
      doorsOpen: '19:00',
      bookedSeatIds: ['R1-1', 'R1-2', 'R2-10', 'R2-11'],
      castLead: 'Zara Mensah & Claire Foy-Whitaker',
    },
    {
      id: 'perf-clerkenwell-1207-1900',
      showId: 'clerkenwell-clockmaker',
      date: '2026-12-07',
      time: '19:00',
      doorsOpen: '18:30',
      bookedSeatIds: ['A1', 'A2', 'B1', 'B2', 'C3', 'C4', 'ML1', 'MR1'],
      castLead: 'Arthur Finch & Samira Patel',
    },
    {
      id: 'perf-clerkenwell-1214-1900',
      showId: 'clerkenwell-clockmaker',
      date: '2026-12-14',
      time: '19:00',
      doorsOpen: '18:30',
      bookedSeatIds: ['A5', 'A6', 'A7', 'B5', 'B6', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6'],
      castLead: 'Arthur Finch & Samira Patel',
      specialNote: 'Horological Guild Archive Viewing',
    },
    {
      id: 'perf-clerkenwell-1221-1900',
      showId: 'clerkenwell-clockmaker',
      date: '2026-12-21',
      time: '19:00',
      doorsOpen: '18:30',
      bookedSeatIds: ['B3', 'B4', 'SF1'],
      castLead: 'Arthur Finch & Samira Patel',
    },
    {
      id: 'perf-waterloo-1209-1945',
      showId: 'waterloo-letters',
      date: '2026-12-09',
      time: '19:45',
      doorsOpen: '19:15',
      bookedSeatIds: ['A1', 'A2', 'A3', 'B1', 'B2', 'C1', 'C2', 'ML1', 'ML2'],
      castLead: 'Daniel O’Connor & Hannah Reid',
    },
    {
      id: 'perf-waterloo-1215-1945',
      showId: 'waterloo-letters',
      date: '2026-12-15',
      time: '19:45',
      doorsOpen: '19:15',
      bookedSeatIds: ['A4', 'A5', 'B4', 'B5', 'C3', 'C4', 'SF1', 'SF2'],
      castLead: 'Daniel O’Connor & Hannah Reid',
    },
    {
      id: 'perf-waterloo-1222-1800',
      showId: 'waterloo-letters',
      date: '2026-12-22',
      time: '18:00',
      doorsOpen: '17:30',
      bookedSeatIds: ['A1', 'A2', 'C5', 'C6'],
      castLead: 'Daniel O’Connor & Hannah Reid',
      specialNote: 'Winter Solstice Early Tide Performance',
    },
    {
      id: 'perf-syon-1210-1900',
      showId: 'syon-masque',
      date: '2026-12-10',
      time: '19:00',
      doorsOpen: '18:30',
      bookedSeatIds: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'ML1', 'ML2', 'MR1', 'MR2'],
      castLead: 'Julian Vance & Rosalind Hart',
      specialNote: 'Black Tie / Winter Velvet Optional',
    },
    {
      id: 'perf-syon-1217-1900',
      showId: 'syon-masque',
      date: '2026-12-17',
      time: '19:00',
      doorsOpen: '18:30',
      bookedSeatIds: [
        'A1','A2','A3','A4','A5','A6','A7','A8',
        'B1','B2','B3','B4','B5','B6','B7','B8',
        'C1','C2','C3','C4','C5','C6','C7','C8',
        'ML1','ML2','ML3','ML4','MR1','MR2','MR3','MR4',
        'SF1','SF2','SF3','SF4'
      ],
      castLead: 'Julian Vance & Rosalind Hart',
      specialNote: 'Sold Out Midwinter Feast',
    },
    {
      id: 'perf-syon-1228-1900',
      showId: 'syon-masque',
      date: '2026-12-28',
      time: '19:00',
      doorsOpen: '18:30',
      bookedSeatIds: ['A3', 'A4', 'C1', 'C2', 'MR1', 'MR2'],
      castLead: 'Julian Vance & Rosalind Hart',
    },
    // January 2027 upcoming dates
    {
      id: 'perf-shadwell-0109-1930',
      showId: 'shadwell-lanterns',
      date: '2027-01-09',
      time: '19:30',
      doorsOpen: '19:00',
      bookedSeatIds: ['A1', 'A2', 'C1', 'C2'],
      castLead: 'Imogen Rhys & David Troughton',
    },
    {
      id: 'perf-clerkenwell-0114-1900',
      showId: 'clerkenwell-clockmaker',
      date: '2027-01-14',
      time: '19:00',
      doorsOpen: '18:30',
      bookedSeatIds: ['B1', 'B2', 'ML1'],
      castLead: 'Arthur Finch & Samira Patel',
    },
  ];

  const bookings: StoreData['bookings'] = [
    {
      id: 'bk-1001',
      reference: 'VSP-2026-4108',
      performanceId: 'perf-shadwell-1205-1930',
      showId: 'shadwell-lanterns',
      attendeeName: 'Amelia Kensington',
      attendeeEmail: 'amelia.kensington@example.co.uk',
      postcode: 'E1W 2AA',
      channel: 'Direct Box Office',
      seatIds: ['A1', 'A2'],
      seatLabels: ['A1 (Promenade Floor)', 'A2 (Promenade Floor)'],
      subtotalPence: 13600,
      feePence: 450,
      discountPence: 0,
      totalPence: 14050,
      accessOrDietaryNotes: 'Prefer step-minimal route if possible',
      paymentIntentId: 'pi_vsp_948101',
      paymentBrand: 'Visa',
      paymentLast4: '4242',
      paymentStatus: 'Paid',
      checkedIn: true,
      checkedInAt: '2026-12-03T18:42:00.000Z',
      createdAt: '2026-11-28T14:20:00.000Z',
    },
    {
      id: 'bk-1002',
      reference: 'VSP-2026-4119',
      performanceId: 'perf-kew-1206-1830',
      showId: 'kew-glasshouse',
      attendeeName: 'Oliver Whitaker',
      attendeeEmail: 'o.whitaker@example.co.uk',
      postcode: 'TW9 1DN',
      channel: 'Member Priority',
      seatIds: ['R1-1', 'R1-2', 'R1-3'],
      seatLabels: ['R1-1 (Promenade Floor)', 'R1-2 (Promenade Floor)', 'R1-3 (Promenade Floor)'],
      subtotalPence: 21600,
      feePence: 450,
      discountPence: 2160,
      totalPence: 19890,
      promoCode: 'LONDON10',
      paymentIntentId: 'pi_vsp_948144',
      paymentBrand: 'Mastercard',
      paymentLast4: '8819',
      paymentStatus: 'Paid',
      checkedIn: false,
      createdAt: '2026-11-29T19:05:00.000Z',
    },
    {
      id: 'bk-1003',
      reference: 'VSP-2026-4132',
      performanceId: 'perf-syon-1210-1900',
      showId: 'syon-masque',
      attendeeName: 'Priya Subramanian',
      attendeeEmail: 'priya.s@example.co.uk',
      postcode: 'SW3 4LY',
      channel: 'Group & Dining',
      seatIds: ['C1', 'C2', 'C3', 'C4'],
      seatLabels: ['C1 (Gallery Banquet)', 'C2 (Gallery Banquet)', 'C3 (Gallery Banquet)', 'C4 (Gallery Banquet)'],
      subtotalPence: 38400,
      feePence: 600,
      discountPence: 0,
      totalPence: 39000,
      accessOrDietaryNotes: '2 vegan tasting menus, 1 nut allergy',
      paymentIntentId: 'pi_vsp_948209',
      paymentBrand: 'Amex',
      paymentLast4: '1004',
      paymentStatus: 'Paid',
      checkedIn: false,
      createdAt: '2026-12-01T10:44:00.000Z',
    },
    {
      id: 'bk-1004',
      reference: 'VSP-2026-4147',
      performanceId: 'perf-clerkenwell-1207-1900',
      showId: 'clerkenwell-clockmaker',
      attendeeName: 'Marcus Vance',
      attendeeEmail: 'mvance@example.co.uk',
      postcode: 'EC1V 9BP',
      channel: 'London Fringe Pass',
      seatIds: ['ML1'],
      seatLabels: ['ML1 (Mezzanine Box)'],
      subtotalPence: 8600,
      feePence: 250,
      discountPence: 0,
      totalPence: 8850,
      paymentIntentId: 'pi_vsp_948288',
      paymentBrand: 'Visa',
      paymentLast4: '0031',
      paymentStatus: 'Paid',
      checkedIn: true,
      checkedInAt: '2026-12-03T18:10:00.000Z',
      createdAt: '2026-12-01T16:12:00.000Z',
    },
    {
      id: 'bk-1005',
      reference: 'VSP-2026-4161',
      performanceId: 'perf-waterloo-1209-1945',
      showId: 'waterloo-letters',
      attendeeName: 'Charlotte Hughes',
      attendeeEmail: 'c.hughes@example.co.uk',
      postcode: 'SE1 7PB',
      channel: 'Direct Box Office',
      seatIds: ['A1', 'A2'],
      seatLabels: ['A1 (Promenade Floor)', 'A2 (Promenade Floor)'],
      subtotalPence: 12800,
      feePence: 350,
      discountPence: 0,
      totalPence: 13150,
      paymentIntentId: 'pi_vsp_948315',
      paymentBrand: 'Apple Pay',
      paymentLast4: '7740',
      paymentStatus: 'Paid',
      checkedIn: false,
      createdAt: '2026-12-02T20:15:00.000Z',
    },
    {
      id: 'bk-1006',
      reference: 'VSP-2026-4175',
      performanceId: 'perf-shadwell-1205-1930',
      showId: 'shadwell-lanterns',
      attendeeName: 'Amelia Kensington',
      attendeeEmail: 'amelia.kensington@example.co.uk',
      postcode: 'E1W 2AA',
      channel: 'Member Priority',
      seatIds: ['C1', 'C2'],
      seatLabels: ['C1 (Gallery Banquet)', 'C2 (Gallery Banquet)'],
      subtotalPence: 16800,
      feePence: 450,
      discountPence: 0,
      totalPence: 17250,
      paymentIntentId: 'pi_vsp_948401',
      paymentBrand: 'Visa',
      paymentLast4: '4242',
      paymentStatus: 'Paid',
      checkedIn: false,
      createdAt: '2026-12-03T09:10:00.000Z',
    },
  ];

  const reviews: Review[] = [
    {
      id: 'rev-1',
      showId: 'shadwell-lanterns',
      authorName: 'Benedict Hargreaves',
      neighbourhood: 'The Stage · London Critic',
      rating: 5,
      title: 'A masterclass in damp brick, brass light, and stillness',
      body: 'Whereas sprawling West End warehouses often mistake volume for atmosphere, Vespera’s staging beneath Wapping Wall trusts forty audience members with genuine quiet. When the lantern shutters drop in Act II, you hear the Thames tide against the culvert.',
      attendedDate: '2026-11-24',
      isCritic: true,
      publication: 'The Stage',
      createdAt: '2026-11-25T10:00:00.000Z',
    },
    {
      id: 'rev-2',
      showId: 'kew-glasshouse',
      authorName: 'Saffron Patel',
      neighbourhood: 'Time Out London',
      rating: 5,
      title: 'Intimate, fragrant, and acoustically devastating',
      body: 'Sitting three feet from a solo cellist beneath towering tree ferns after Kew has locked its gates feels illicit in the finest way. Every spoken exchange lands with razor clarity.',
      attendedDate: '2026-11-29',
      isCritic: true,
      publication: 'Time Out London',
      createdAt: '2026-11-30T09:30:00.000Z',
    },
    {
      id: 'rev-3',
      showId: 'clerkenwell-clockmaker',
      authorName: 'Graham Whitaker',
      neighbourhood: 'Islington N1',
      rating: 5,
      title: 'Best local London theatre discovery of the winter',
      body: 'We booked seats in the Mezzanine Box after reading about the crypt restoration. Being handed a real 19th-century verge escapement while the scene played out two yards away had our whole row leaning forward.',
      attendedDate: '2026-11-27',
      isCritic: false,
      createdAt: '2026-11-28T22:15:00.000Z',
    },
    {
      id: 'rev-4',
      showId: 'waterloo-letters',
      authorName: 'Eleanor & Sam Reed',
      neighbourhood: 'Bermondsey SE1',
      rating: 5,
      title: 'Thoughtful pacing and genuine Southbank magic',
      body: 'The hot spiced apple tea and woollen blankets at the river arch made December feel cosy rather than cold. The live clarinet cue timed with the passing river clipper gave me chills.',
      attendedDate: '2026-12-01',
      isCritic: false,
      createdAt: '2026-12-02T11:40:00.000Z',
    },
    {
      id: 'rev-5',
      showId: 'syon-masque',
      authorName: 'Dr. Tobias Sterling',
      neighbourhood: 'Chiswick W4',
      rating: 4,
      title: 'Sublime candlelit supper and razor-sharp ensemble',
      body: 'The Jacobean intrigue plays right across the oak dining tables without ever forcing awkward audience participation. Venison and roasted celeriac courses were superb.',
      attendedDate: '2026-11-30',
      isCritic: false,
      createdAt: '2026-12-01T14:05:00.000Z',
    },
  ];

  const emailLogs: EmailDispatchLog[] = [
    {
      id: 'eml-101',
      bookingId: 'bk-1001',
      performanceId: 'perf-shadwell-1205-1930',
      recipientEmail: 'amelia.kensington@example.co.uk',
      recipientName: 'Amelia Kensington',
      type: 'Booking Confirmation',
      subject: 'Your E-Ticket for The Shadwell Lanterns · Ref VSP-2026-4108',
      previewText: '2 Promenade Floor seats confirmed for 5 Dec at 19:30 · Wapping Hydraulic Vaults E1W 3SG',
      htmlBody:
        '<p>Dear Amelia Kensington,</p><p>Your seats <strong>A1, A2</strong> for <strong>The Shadwell Lanterns</strong> at Wapping Hydraulic Vaults (14 Wapping Wall, E1W 3SG) are confirmed for <strong>2026-12-05 at 19:30</strong>.</p><p>Entry Cue: Knock thrice on the riveted iron postern beside Shadwell Basin.</p>',
      deliveryMode: 'London Box Office Sandbox',
      status: 'Delivered',
      sentAt: '2026-11-28T14:20:03.000Z',
    },
    {
      id: 'eml-102',
      bookingId: 'bk-1002',
      performanceId: 'perf-kew-1206-1830',
      recipientEmail: 'o.whitaker@example.co.uk',
      recipientName: 'Oliver Whitaker',
      type: '24h Curtain Reminder',
      subject: 'Tomorrow Night: Secret Lion Gate Entry for Glasshouse at Kew After Dark',
      previewText: 'Doors open 18:00 · Warm conservatory climate 18°C · Seats R1-1, R1-2, R1-3',
      htmlBody:
        '<p>Dear Oliver Whitaker,</p><p>We look forward to welcoming your party tomorrow evening at Richmond Botanical Conservatory. Please present booking reference <strong>VSP-2026-4119</strong> at the Lion Gate Brass Lantern from 18:00.</p>',
      deliveryMode: 'London Box Office Sandbox',
      status: 'Delivered',
      sentAt: '2026-12-03T10:00:00.000Z',
    },
    {
      id: 'eml-103',
      bookingId: 'bk-1003',
      performanceId: 'perf-syon-1210-1900',
      recipientEmail: 'priya.s@example.co.uk',
      recipientName: 'Priya Subramanian',
      type: 'Booking Confirmation',
      subject: 'Your Banquet Folios for A Winter Masque at Syon · Ref VSP-2026-4132',
      previewText: '4 Gallery Banquet seats confirmed · Dietary notes logged (2 vegan, 1 nut allergy)',
      htmlBody:
        '<p>Dear Priya Subramanian,</p><p>Your Gallery Banquet table <strong>C1–C4</strong> is reserved for <strong>2026-12-10 at 19:00</strong>. Our kitchen brigade has confirmed your dietary accommodations.</p>',
      deliveryMode: 'London Box Office Sandbox',
      status: 'Delivered',
      sentAt: '2026-12-01T10:44:02.000Z',
    },
  ];

  return {
    shows,
    performances,
    bookings,
    reviews,
    emailLogs,
    emailSettings: {
      autoConfirmOnBooking: true,
      auto24hVaultReminder: true,
      postShowReviewInvite: true,
      includeSecretDoorCode: true,
    },
  };
}
