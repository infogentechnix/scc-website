/**
 * Fills an empty database with the content of the current sccnsw.org.au site.
 *
 *   npm run seed            add content if the database has no pages yet
 *   npm run seed -- --reset delete pages, albums, board members, posts and media first
 *
 * Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to also create the first admin account.
 */
import 'dotenv/config'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { getPayload } from 'payload'
import config from '../payload.config'
import { rt, type RtBlock } from './richtext'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const img = (f: string) => path.join(dirname, 'images', f)
// A fresh object per call: storage hooks write flags into the context, and a shared one
// made every upload after the first skip Vercel Blob.
const ctx = () => ({ disableRevalidate: true })

const solid = (label: string, url: string) => ({ label, url, style: 'solid' as const })
const outline = (label: string, url: string) => ({ label, url, style: 'outline' as const })

const services = [
  ['Aboriginal Cultural & Linguistic Revival', 'We work to revitalise Aboriginal languages and cultural practices, fostering pride and continuity in cultural heritage within Aboriginal communities.'],
  ['Care Advice and Networks', 'We provide culturally sensitive guidance and create supportive networks to assist individuals and families in navigating healthcare, legal, and social services.'],
  ['Aboriginal Initiatives', 'Led by Aboriginal leaders on our board, these initiatives focus on empowering Aboriginal communities by amplifying their voices, promoting their rights, and addressing their unique challenges.'],
  ['Community & Economic Development', 'SCC supports community-driven economic projects that build self-sufficiency, increase employment opportunities, and strengthen local economies.'],
  ['Professional Development', 'Our programs focus on skill-building, career growth, and networking opportunities, empowering individuals to thrive professionally and contribute meaningfully to their communities.'],
  ['Community Copyrights', 'SCC advocates for the protection of cultural knowledge, ensuring that communities retain ownership of their intellectual and cultural property.'],
  ['Social Connections', 'We foster social bonds within and across communities through networking events, support groups, and activities that encourage shared experiences and collaboration.'],
  ['Social Enterprise', 'We support social enterprises that address community needs, create sustainable job opportunities, and reinvest profits into local development and social causes.'],
  ['Co-operatives', 'SCC promotes co-operatives as community-owned businesses, helping members share resources, generate income, and work together toward common economic goals.'],
  ['Young People', 'Through youth-focused programs, we engage young people in leadership, education and community activities, inspiring the next generation to become advocates.'],
  ['Homelessness', 'We assist people experiencing homelessness by providing resources, connections to services, and advocating for affordable housing and supportive programs needed in the community.'],
]

const board: { name: string; position?: string; photo?: string; bio: string }[] = [
  { name: 'Tito Scohel', photo: 'board-Tito.jpg', bio: 'Tito Scohel is a Bengali Australian from Gadigal country with an academic background in post-colonial literature and Policy Studies (Sydney), and a professional background in advocacy for diversity, community development and social policy in the NFP sector and local government across the greater Sydney region.' },
  { name: 'Lee Buckley', position: 'Treasurer', photo: 'board-Lee-Buckley.jpg', bio: 'Lee Buckley is an academic from Torrens University Australia and has been teaching Business IT at Torrens and WSU since 2019. Lee is also a patron of Rotary Club and Toastmasters.' },
  { name: 'Murray Hipwell', position: 'Advisor', photo: 'board-Murray-Hipwell.jpg', bio: 'First Nations culture and heritage. A proud Wiradjuri man, Murray has a background in Aboriginal language, training, employability skills and mental health.' },
  { name: 'Scyma Afriecq', position: 'Secretary', photo: 'board-Scyma-Afriecq.jpg', bio: 'Scyma Afriecq has a track record of community development, care management and health for more than 17 years across greater Sydney, and has worked for numerous key services: NFPs and peak bodies.' },
  { name: 'Tony Pang', position: 'Adviser', photo: 'board-Tony-Pang.jpg', bio: 'Anthony Pang is an accountant and justice of the peace. He is currently the Secretary/Director of CASS Group, Director of Meals on Wheels (Ku-ring-gai, Hornsby, Northern Beaches), a member of the Cemetery/Crematoria Consultative Committee (CCNSW) and the NSW Police Multicultural Advisory Council (PMAC).' },
  { name: 'Masepha Banu', position: 'Adviser, South Sea Islander Community', photo: 'board-Masepha-Banu.jpg', bio: 'Masepha Banu has a background in ASIC, AEC, banking and community engagement in NSW and Queensland.' },
  { name: 'Sajid Ali', position: 'IT Adviser', photo: 'board-Sajid-Ali.jpg', bio: 'Advisor, Business Technology. Project Management Professional with 23+ years of experience in billing, service management and client relationships; ICT procurement, vendor management, technology leadership, IT asset management, service delivery management and data centre services across APAC for banking and financial clients including NAB, ING, MLC, TAL and Westpac.' },
  { name: 'Hatice Vural', position: 'Adviser', photo: 'board-Hatice-Vural.jpg', bio: 'Hatice Vural is one of the leading practitioners of health, education and community development across Greater Western Sydney, with a background in numerous NFPs and local government.' },
  { name: 'Bronwyn Williams', photo: 'board-Bromwyn-Williams.jpg', bio: 'Bronwyn Williams, of Cook Islands and Niuean descent, is a Senior Project Officer – Community and Primary at Western Sydney University. She supports Pacific, refugee, asylum seeker and migrant communities, advocating for higher education access for underrepresented groups. She is currently pursuing a PhD in education.' },
  { name: 'Bishop Laryea', bio: 'Bishop Laryea (also known as Samuel Laryea) has a great passion for empowering and supporting individuals and whole communities. Over the past 20 years he has specialised in youth and child development and community development work. He has a particular interest in mental health, socio-economic disadvantage, youth education and community involvement and participation.' },
  { name: 'Mike Mikall Chong', position: 'Adviser', photo: 'board-MCheong.jpg', bio: 'Rockdale Citizen of the Year 2012. Tourism promoter, publisher of a travel magazine and events organiser.\nPrevious roles include Chairman of Bexley Uniting Church, Founder/President of Skills Council of Australia, Bexley Chamber of Commerce, Secretary of Kuala Lumpur YMCA, Chairman of Kuala Lumpur Tourism Association, Secretary of PATA Malaysia Chapter and Chairman of St George Migrant Resource Centre, Rockdale.' },
  { name: 'Asif Hossain', position: 'Advisory Board Member', bio: 'Asif Hossain is a senior banking executive with more than 20 years of leadership experience in Australia’s financial services sector, holding senior roles at Westpac across governance, strategic planning, operational excellence and regulatory oversight.\nAs an Advisory Board Member, Asif brings expertise in financial governance, risk management and organisational strategy, with a particular interest in fostering inclusive and resilient communities.' },
]

const albums: { title: string; date: string; description?: string; photos: string[] }[] = [
  { title: 'Community day, August 2022', date: '2022-08-15', photos: ['gallery-15Aug22.1.jpg', 'gallery-IMG_20220815_135103_edit_13358197678690.jpg'] },
  { title: 'Community gathering, March 2023', date: '2023-03-12', photos: ['gallery-IMG_20230312_152434_edit_207559398773.jpg'] },
  {
    title: 'SCC community moments',
    date: '2024-11-01',
    description: 'Photos from the previous SCC website.',
    photos: ['site-Palagan.jpg', 'site-MChamps.jpg', 'site-TCM.Yabon_.jpg', 'site-NPearson.jpg', 'gallery-NPH.jpg', 'gallery-Bay1.jpg', 'gallery-WilmotCH.jpg', 'gallery-YY.jpg', 'gallery-bandana.jpg', 'gallery-BNY4.jpg', 'gallery-CarishmaNathan.jpg', 'gallery-IanMcD.jpg'],
  },
]

async function run() {
  const payload = await getPayload({ config })
  const reset = process.argv.includes('--reset') || process.env.SEED_RESET === 'true'

  if (reset) {
    for (const collection of ['pages', 'posts', 'events', 'gallery-albums', 'board-members', 'media'] as const) {
      await payload.delete({ collection, where: { id: { exists: true } }, overrideAccess: true, context: ctx() })
    }
    payload.logger.info('Cleared existing content.')
  } else {
    const { totalDocs } = await payload.count({ collection: 'pages' })
    if (totalDocs > 0) {
      payload.logger.info('The database already has pages. Run with --reset to replace them.')
      process.exit(0)
    }
  }

  const email = process.env.SEED_ADMIN_EMAIL
  const password = process.env.SEED_ADMIN_PASSWORD
  if (email && password) {
    const existing = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1 })
    if (!existing.docs.length) {
      await payload.create({ collection: 'users', overrideAccess: true, data: { email, password, name: 'Site admin', role: 'admin' } })
      payload.logger.info(`Created admin ${email}`)
    }
  }

  // Pictures
  const media = new Map<string, number>()
  const upload = async (file: string, alt: string) => {
    if (media.has(file)) return media.get(file)!
    const doc = await payload.create({ collection: 'media', overrideAccess: true, data: { alt }, filePath: img(file), context: ctx() })
    media.set(file, doc.id as number)
    return doc.id as number
  }

  for (const a of albums) {
    const ids: number[] = []
    for (const p of a.photos) ids.push(await upload(p, `${a.title}: SCC members and friends`))
    await payload.create({ collection: 'gallery-albums', overrideAccess: true, context: ctx(), data: { title: a.title, date: a.date, description: a.description, photos: ids } })
  }

  for (const [i, m] of board.entries()) {
    const photo = m.photo && fs.existsSync(img(m.photo)) ? await upload(m.photo, m.name) : undefined
    await payload.create({ collection: 'board-members', overrideAccess: true, context: ctx(), data: { name: m.name, position: m.position, bio: m.bio, photo, order: (i + 1) * 10 } })
  }

  const homeMosaic = [await upload('gallery-NPH.jpg', 'SCC members at a community event'), await upload('site-Palagan.jpg', 'Performers on stage at a cultural celebration'), await upload('site-MChamps.jpg', 'SCC members and friends'), await upload('site-TCM.Yabon_.jpg', 'SCC members at a community gathering'), await upload('site-NPearson.jpg', 'SCC members at a street festival'), await upload('gallery-WilmotCH.jpg', 'SCC members at Willmot Community Hub')]
  const aboutImg = await upload('site-about-scc-new.jpg', 'Southern Communities Council members')

  const page = async (data: Record<string, unknown>) =>
    payload.create({ collection: 'pages', overrideAccess: true, context: ctx(), data: { _status: 'published', ...data } as never })

  const membershipCallout = {
    blockType: 'callout',
    tag: 'Become a member',
    heading: 'Empower change together',
    text: 'Join the Southern Communities Council and become part of a vibrant community dedicated to empowering those from the Global South. As a member you’ll gain access to valuable resources, networking opportunities and a platform for advocacy that amplifies your voice. Your membership supports our mission to uplift communities, promote cultural revival and create pathways for improved liveability.',
    buttons: [solid('Join now', '/membership'), outline('Donate', '/donate'), outline('Volunteer', '/volunteer')],
  }

  await page({
    title: 'Home',
    slug: 'home',
    meta: { title: 'Southern Communities Council (SCC) · Place, People, Peace', description: 'An advocacy, networking and support platform empowering Global South voices in New South Wales.' },
    layout: [
      { blockType: 'hero3d', tag: 'Place · People · Peace', heading: 'Empowering Global South voices across NSW', text: 'Our mission is to empower marginalised voices from the Global South and promote social justice through sustainable initiatives and inclusive practices.', buttons: [solid('Apply for membership', '/membership'), outline('Learn more', '/about-us')] },
      {
        blockType: 'actionCards',
        cards: [
          { icon: 'heart', title: 'Give a donation', text: 'Your donation helps empower communities and create change.', url: '/donate' },
          { icon: 'people', title: 'Become a volunteer', text: 'Your time is invaluable in uplifting communities and promoting change.', url: '/volunteer' },
          { icon: 'calendar', title: 'Join events', text: 'Participate in our events, connect with others and promote empowerment.', url: '/event' },
        ],
      },
      {
        blockType: 'textImage',
        tag: 'Together we can make a difference',
        heading: 'An advocacy, networking and support platform',
        body: rt([
          'The Southern Communities Council (SCC) is dedicated to uplifting the voices and rights of individuals and communities from the Global South. Our mission is rooted in principles of ecology, people and peace, which are woven into all our initiatives and actions.',
          'SCC aims to empower those impacted by both historical colonialism and current-day discriminatory practices in Australia, fostering an inclusive and equitable society for all.',
        ]),
        buttons: [outline('About us', '/about-us'), outline('Our gallery', '/our-gallery')],
        images: homeMosaic,
      },
      { blockType: 'cardsGrid', tag: 'SCC services', heading: 'Culturally appropriate services, mindful of Aboriginal traditions and values', intro: 'Providing a diverse range of services, encompassing but not limited to the following.', numbered: true, cards: services.map(([title, text]) => ({ title, text })) },
      membershipCallout,
      { blockType: 'certification', badge: 'Registered incorporated association · NSW', heading: 'Certified and accountable', text: 'The Southern Communities Council is proud to be a registered incorporated association in New South Wales, certified under the Associations Incorporation Act 2009. This certification, issued by NSW Fair Trading, underscores our commitment to operating with transparency and accountability while advocating for the rights and voices of individuals and communities from the Global South.' },
      { blockType: 'eventsList', tag: 'Upcoming events', heading: 'Workshops, panels and cultural celebrations', intro: 'Engaging events designed to amplify the voices of the Global South and foster community solidarity.', limit: 3 },
      { blockType: 'newsList', tag: 'Recent news', heading: 'Latest from SCC', intro: 'Milestones, achievements and initiatives that reflect our commitment to advocacy and empowerment.', limit: 3 },
    ],
  })

  await page({
    title: 'About Us',
    slug: 'about-us',
    header: { tag: 'About SCC', heading: 'Who we are', intro: 'A committed platform for advocacy, networking and support, serving communities from the Global South.' },
    layout: [
      {
        blockType: 'textImage',
        tag: 'Who we are',
        heading: 'A pluralist organisation, unique in Australia',
        body: rt([
          'The Southern Communities Council (SCC) is a committed platform for advocacy, networking, and support, serving communities from the Global South. As a pluralist organisation, SCC is unique among Australian organisations, with a Board that includes respected local Aboriginal Elders.',
          'SCC’s mission is rooted in addressing the historical impacts of colonisation, which weakened public infrastructures and restricted access to resources for these communities, and the 1960s policies that limited our representation in governance. Despite diverse backgrounds, SCC members are united by a shared commitment to ecological stewardship, community strength, and peace.',
        ]),
        buttons: [outline('Contact us', '/contact-us')],
        images: [aboutImg],
      },
      {
        blockType: 'callout',
        tag: 'Our purpose',
        heading: 'Purpose of the Southern Communities Council',
        text: 'SCC serves as a vital advocacy, networking, and support platform for individuals from the Global South. Rooted in foundational commitments to ecology, people, and peace, SCC welcomes all who seek to empower communities impacted by historical and ongoing oppressive power structures in Australia. By fostering inclusivity and collaboration, we aim to uplift voices, share resources, and promote social justice, ensuring that everyone can contribute to a more equitable future for all.',
        buttons: [solid('Join now', '/membership')],
      },
      { blockType: 'list', tag: 'Our objectives', heading: 'What we work towards', items: ['Representation', 'Advocacy', 'Networking', 'Participation', 'Support', 'Employment', 'Improved liveability', 'Enhanced access to public resources', 'Sound ecology by caring for the land, including flora and fauna', 'International co-operation and peace where possible'].map((text) => ({ text })) },
      { blockType: 'list', tag: 'Why SCC?', heading: 'Communities from the Global South face dual hegemonic suppression', items: [{ text: 'Incapacitated infrastructures and public institutions due to colonisation.' }, { text: 'Arrested access due to 1960s policies and lack of representation in Australia.' }] },
    ],
  })

  await page({
    title: 'Board Members',
    slug: 'board-members',
    header: { tag: 'About SCC', heading: 'Board members', intro: 'The people who guide the Southern Communities Council, including respected Aboriginal Elders and leaders from across the Global South diaspora.' },
    layout: [{ blockType: 'boardList' }],
  })

  await page({
    title: 'Our Gallery',
    slug: 'our-gallery',
    header: { tag: 'Our gallery', heading: 'Moments from our community', intro: 'Photo albums from SCC events, gatherings and celebrations, newest first.' },
    layout: [{ blockType: 'galleryList' }],
  })

  await page({
    title: 'What We Do',
    slug: 'what-we-do',
    header: { tag: 'SCC services', heading: 'What we do', intro: 'Providing a diverse range of culturally appropriate services that are mindful of Aboriginal traditions and values, encompassing but not limited to the following.' },
    layout: [{ blockType: 'cardsGrid', numbered: true, cards: services.map(([title, text]) => ({ title, text })) }, membershipCallout],
  })

  await page({
    title: 'Membership',
    slug: 'membership',
    header: { tag: 'Get involved', heading: 'Membership application', intro: 'All prospective members of SCC are required to complete this registration form.' },
    layout: [{ blockType: 'form', form: 'membership', heading: 'Apply for membership', intro: 'Pay your membership fee by bank transfer, then upload the receipt with your application.', showBankDetails: true }],
  })

  await page({
    title: 'Donate',
    slug: 'donate',
    header: { tag: 'Get involved', heading: 'Donate', intro: 'Make a difference today. Your donation helps us create lasting change.' },
    layout: [{ blockType: 'form', form: 'donation', heading: 'Make a donation', intro: 'Transfer your donation to the account below, then send us your details and receipt so we can thank you.', showBankDetails: true }],
  })

  await page({
    title: 'Volunteer',
    slug: 'volunteer',
    header: { tag: 'Get involved', heading: 'Volunteer with SCC', intro: 'Together we can make a difference.' },
    layout: [
      {
        blockType: 'richText',
        content: rt([
          'Volunteers play an essential role in advancing our mission to empower marginalised voices from the Global South and promote social justice through sustainable initiatives and inclusive practices. By lending your time, skills, and passion, you will help us amplify the voices of those who need it most and contribute to building a more equitable and inclusive world.',
          { h: 2, text: 'Why volunteer with SCC?' },
          'Our volunteers are an integral part of the team, contributing to a range of impactful activities. Whether you’re fundraising, assisting with events, supporting our social media campaigns, or offering your professional expertise, your involvement directly helps strengthen communities, uplift individuals, and drive positive social change.',
          { h: 2, text: 'Areas to volunteer' },
          'We welcome volunteers with a variety of skills, from technical expertise to a passion for social justice. Here are a few ways you can get involved:',
          { ul: [
            'Community Development: help support and build sustainable programs that address economic, social, and cultural needs in the Global South.',
            'Advocacy & Outreach: amplify the voices of the marginalised by assisting with awareness campaigns, media outreach, and community education initiatives.',
            'Event Support: help coordinate or assist at events, workshops, and gatherings that promote empowerment, connection, and collaboration.',
            'Social Media & Communications: share your digital skills to create content, manage our social media, and engage online communities.',
            'Professional Expertise: lend your specialised skills in areas such as IT, legal services, healthcare, and education to strengthen our programs.',
          ] },
          { h: 2, text: 'How to become a volunteer' },
          'If you’re passionate about empowering communities and promoting social change, we would love to have you as part of the SCC team. Send us a message below to discuss how you can contribute your time and expertise.',
        ] as RtBlock[]),
      },
      { blockType: 'form', form: 'contact', heading: 'Tell us how you’d like to help' },
    ],
  })

  await page({
    title: 'Events',
    slug: 'event',
    header: { tag: 'Events', heading: 'Upcoming events', intro: 'Workshops, panel discussions and cultural celebrations that provide platforms for sharing experiences, building networks, and promoting understanding.' },
    layout: [{ blockType: 'eventsList', limit: 24 }, { blockType: 'eventsList', heading: 'Past events', showPast: true, limit: 12 }],
  })

  await page({
    title: 'News',
    slug: 'news',
    header: { tag: 'News', heading: 'Recent news', intro: 'Stay informed with the latest updates from the Southern Communities Council.' },
    layout: [{ blockType: 'newsList', limit: 30 }],
  })

  await page({
    title: 'Contact Us',
    slug: 'contact-us',
    header: { tag: 'Contact', heading: 'Contact us', intro: 'Visit one of our offices, call, or send us a message.' },
    layout: [{ blockType: 'contactDetails', showForm: true }],
  })

  const privacy = JSON.parse(fs.readFileSync(path.join(dirname, 'privacy.json'), 'utf8'))['privacy-policy']
  await page({
    title: 'Privacy Policy',
    slug: 'privacy-policy',
    layout: [
      {
        blockType: 'richText',
        content: rt(
          (privacy.blocks as [string, string][])
            .map(([tag, t]) => (tag.startsWith('h') ? { h: (tag === 'h3' ? 2 : 3) as 2 | 3, text: t } : t)),
        ),
      },
    ],
  })

  // The two posts on the old site are still placeholder text: keep their addresses as drafts.
  for (const p of [
    { title: 'How art creates social change in 5 TED Talks', slug: 'how-art-creates-social-change-in-5-ted-talks' },
    { title: 'Imagine every girl had an education', slug: 'imagine-every-girl-had-an-education' },
  ]) {
    await payload.create({ collection: 'posts', overrideAccess: true, context: ctx(), draft: true, data: { ...p, publishedDate: '2024-11-09T00:00:00.000Z', excerpt: 'Draft copied from the old site. Replace this text before publishing.', _status: 'draft' } })
  }

  await payload.updateGlobal({
    slug: 'site-settings',
    overrideAccess: true,
    context: ctx(),
    data: {
      menu: [
        { label: 'Home', url: '/' },
        { label: 'About', url: '/about-us', children: [{ label: 'About us', url: '/about-us' }, { label: 'Board members', url: '/board-members' }, { label: 'Our gallery', url: '/our-gallery' }] },
        { label: 'What we do', url: '/what-we-do' },
        { label: 'Get involved', url: '/membership', children: [{ label: 'Membership', url: '/membership' }, { label: 'Donate', url: '/donate' }, { label: 'Volunteer', url: '/volunteer' }] },
        { label: 'Events', url: '/event' },
        { label: 'News', url: '/news' },
        { label: 'Contact', url: '/contact-us' },
      ],
      menuButton: { label: 'Become a member', url: '/membership' },
      email: 'info@sccnsw.org.au',
      phones: [{ number: '0400 505 122' }, { number: '02 9564 1277' }],
      offices: [
        { name: 'Sydney', address: 'Suite 805-806, L8, 97-99 Bathurst Street\nSydney NSW 2000' },
        { name: 'Inner West', address: 'Hut 24A, 142 Addison Road\nMarrickville NSW 2204', phone: '02 9564 1277' },
        { name: 'Bayside & Shire', address: '2 William Street\nRockdale NSW 2216' },
        { name: 'Parramatta', address: 'Level 1, 378-380 Church St\nParramatta NSW 2150' },
        { name: 'Blacktown', address: 'Suite 114, Level 1, 30 Campbell Street\nBlacktown NSW 2148' },
      ],
      bank: { bsb: '062-121', accountNumber: '1119-1270' },
      tagline: 'Place · People · Peace. An advocacy, networking and support platform for Global South communities in New South Wales.',
      acknowledgement: 'The Southern Communities Council acknowledges the Traditional Custodians of the lands on which we live and work across New South Wales, and pays respect to Elders past and present.',
      social: [{ platform: 'facebook', url: 'https://www.facebook.com/SCCNSW.org.au/' }],
      footerColumns: [
        { heading: 'About', links: [{ label: 'About us', url: '/about-us' }, { label: 'Board members', url: '/board-members' }, { label: 'Our gallery', url: '/our-gallery' }, { label: 'What we do', url: '/what-we-do' }] },
        { heading: 'Get involved', links: [{ label: 'Membership', url: '/membership' }, { label: 'Donate', url: '/donate' }, { label: 'Volunteer', url: '/volunteer' }, { label: 'Events', url: '/event' }, { label: 'News', url: '/news' }] },
      ],
      credit: 'Special thanks to appandwebsite.au for developing our first website.',
    },
  })

  payload.logger.info('Seed complete.')
  process.exit(0)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
