/**
 * The text on each service page (/find-a-specialist/[service]), around the
 * questionnaire: a short answer above it, and what to check plus FAQs below.
 * Facts only, written to be quoted by search and AI engines. No costs until
 * the owner supplies real North East figures. Trade schemes come from
 * config/schemes.ts, so they match the How we check page.
 *
 * When you change a page's text, update `reviewed` (shown as "Last reviewed").
 */

export interface Faq {
  q: string;
  a: string;
}

export interface ServicePageContent {
  /** One or two sentences: what this service covers, shown above the questionnaire. */
  lead: string;
  /** What a homeowner should check before hiring, for this kind of work. */
  checks: string[];
  /** Questions specific to this service. Shared questions are added after them. */
  faqs: Faq[];
  /** YYYY-MM-DD: when the text was last checked. */
  reviewed: string;
}

const REVIEWED = "2026-12-03";

export const servicePages: Record<string, ServicePageContent> = {
  "windows-doors": {
    lead: "Replacement windows, front and back doors, French and bi-fold doors, and garage doors.",
    checks: [
      "Replacement windows and external doors must meet Building Regulations. An installer registered with a competent person scheme can certify this for you; otherwise your council's building control must approve it.",
      "Ask for the compliance certificate when the job is finished and keep it. Buyers' solicitors usually ask for it when you sell.",
      "Check what the guarantee covers (frames, glass units, hardware and fitting) and for how long, and whether it's insurance-backed.",
    ],
    faqs: [
      {
        q: "Do I need planning permission for new windows?",
        a: "Usually not, if they're similar in appearance to the ones you have. You may need permission if your home is listed, in a conservation area with extra restrictions, or a flat. Check with your council if any of these apply.",
      },
      {
        q: "What certificate should I get for new windows?",
        a: "A certificate showing the work meets Building Regulations, either from the installer's competent person scheme (such as FENSA or Certass) or from your council's building control.",
      },
    ],
    reviewed: REVIEWED,
  },
  "conservatory-roofs": {
    lead: "Replacing a conservatory roof with a new glazed roof, or with a solid or tiled roof to make it more usable all year.",
    checks: [
      "Replacing a glazed roof with a solid one usually needs Building Regulations approval, because the structure must carry the extra weight. Ask who will apply for it.",
      "Ask whether the existing frames and base are strong enough, and how the installer has checked.",
      "Get the specification in writing: roof system, insulation, any windows in the roof, and what happens to the walls and floor.",
    ],
    faqs: [
      {
        q: "Does a solid conservatory roof need Building Regulations approval?",
        a: "Usually yes. Building control looks at the structure, insulation and ventilation. A like-for-like glazed replacement normally doesn't need approval in the same way.",
      },
      {
        q: "Will a new roof make my conservatory usable in winter?",
        a: "A well-insulated solid or tiled roof usually makes it warmer in winter and cooler in summer than polycarbonate or older glass. Ask the installer what difference to expect for your conservatory.",
      },
    ],
    reviewed: REVIEWED,
  },
  extensions: {
    lead: "Single and two-storey extensions, kitchen and garden-room extensions, and new-build homes.",
    checks: [
      "Find out whether you need planning permission or whether the extension falls under permitted development. A lawful development certificate from your council confirms it.",
      "Every extension needs Building Regulations approval from your council's building control or a registered building control approver.",
      "If you're building on or near a shared wall or boundary, the Party Wall etc. Act 1996 may mean you must give your neighbours notice.",
      "Get a written quote that says exactly what's included, and agree stage payments rather than paying a large sum up front.",
    ],
    faqs: [
      {
        q: "Do I need planning permission for an extension?",
        a: "Not always. Many single-storey rear extensions are permitted development, within limits on size and height. Listed buildings, conservation areas and flats have extra restrictions. Check with your council or the Planning Portal before you start.",
      },
      {
        q: "What's the difference between planning permission and Building Regulations?",
        a: "Planning permission is about how a building looks and affects its surroundings. Building Regulations are about how it's built: structure, fire safety, insulation and drainage. Most extensions need Building Regulations approval even when they don't need planning permission.",
      },
    ],
    reviewed: REVIEWED,
  },
  "loft-conversions": {
    lead: "Turning your loft into a bedroom, office or extra living space, including dormer and roof-light conversions.",
    checks: [
      "Every loft conversion needs Building Regulations approval, covering the floor, stairs, fire safety and insulation.",
      "Many conversions are permitted development, within limits on volume and design, but some need planning permission. Check before you commit.",
      "If the work affects a wall you share with a neighbour, you may need to give notice under the Party Wall etc. Act 1996.",
    ],
    faqs: [
      {
        q: "Is my loft suitable for a conversion?",
        a: "It depends mainly on the head height, the roof structure and where the stairs can go. A specialist or architect can measure and tell you what's possible.",
      },
      {
        q: "Do I need planning permission for a loft conversion?",
        a: "Often not, if it's within permitted development limits. Dormers at the front, listed buildings, conservation areas and flats usually need permission. Check with your council or the Planning Portal.",
      },
    ],
    reviewed: REVIEWED,
  },
  "architecture-planning": {
    lead: "Drawings, planning applications and Building Regulations plans for extensions, loft conversions and alterations.",
    checks: [
      "Only people registered with the Architects Registration Board can call themselves architects. You can check the register online.",
      "Architectural technologists and planning consultants don't have to be registered, but many belong to professional bodies. Ask about their experience with similar projects.",
      "Agree in writing what's included: measured survey, drawings, planning application, Building Regulations drawings, and any fees for revisions.",
    ],
    faqs: [
      {
        q: "Do I need an architect for an extension?",
        a: "Not necessarily. Many home extensions are designed by architectural technologists or designers. What matters is that the drawings are right for planning and Building Regulations, and that the person has done similar work.",
      },
      {
        q: "What drawings do I need?",
        a: "Usually planning drawings (if you need planning permission) and more detailed Building Regulations drawings showing how it will be built. Your builder will also work from these.",
      },
    ],
    reviewed: REVIEWED,
  },
  roofing: {
    lead: "Re-roofing, roof repairs, flat roofs and chimney work.",
    checks: [
      "Re-roofing more than a quarter of a roof usually needs Building Regulations approval, which normally means adding insulation. A roofer registered with Competent Roofer can certify this; otherwise building control approves it.",
      "Ask who arranges and pays for scaffolding, and how long it will be up.",
      "Check what the guarantee covers and for how long, and whether it's insurance-backed.",
    ],
    faqs: [
      {
        q: "Do I need planning permission to replace my roof?",
        a: "Usually not, if the new roof looks similar to the old one. Listed buildings, conservation areas and changes to the roof's shape or materials may need permission.",
      },
      {
        q: "Should I repair or replace my roof?",
        a: "It depends on the age and condition of the roof. Ask a roofer to explain what they've found, with photos, and whether a repair would last.",
      },
    ],
    reviewed: REVIEWED,
  },
  "solar-battery": {
    lead: "Solar panels, battery storage, or both, for your home.",
    checks: [
      "Choose an MCS-certified installer. MCS certification is usually needed to be paid for the electricity you export under the Smart Export Guarantee.",
      "The installer should notify your electricity network operator about the system. Ask them to confirm they will.",
      "Ask for an estimate of how much electricity the system will generate, and how it was worked out for your roof.",
    ],
    faqs: [
      {
        q: "Do I need planning permission for solar panels?",
        a: "Usually not for panels on the roof of a house. Listed buildings, conservation areas and flats may need permission. Check with your council if any of these apply.",
      },
      {
        q: "Can I add a battery later?",
        a: "Usually yes. Ask the installer whether the inverter they're fitting can work with a battery, or whether you'd need another.",
      },
    ],
    reviewed: REVIEWED,
  },
  "heat-pumps": {
    lead: "Air source and ground source heat pumps, and air conditioning.",
    checks: [
      "Choose an MCS-certified installer. It's needed for the government's Boiler Upgrade Scheme grant in England and Wales, which the installer applies for.",
      "Ask for a heat loss calculation for your home. It's how the installer should size the heat pump and radiators.",
      "Air conditioning and some heat pump work involves refrigerant gas, which by law needs F gas certification.",
    ],
    faqs: [
      {
        q: "Can I get a grant for a heat pump?",
        a: "The government's Boiler Upgrade Scheme gives a grant towards an air source or ground source heat pump in England and Wales. Your installer applies for it. Check the current amount and rules on GOV.UK.",
      },
      {
        q: "Will a heat pump work in an older home?",
        a: "Often yes, but it may need better insulation or larger radiators. A heat loss calculation shows what your home needs.",
      },
    ],
    reviewed: REVIEWED,
  },
  "ev-charging": {
    lead: "A home charge point for an electric or plug-in hybrid car.",
    checks: [
      "A charge point usually needs a new circuit, so it must be fitted by a registered electrician who can certify the work meets Building Regulations.",
      "Charge points sold for home use must have smart charging features. Ask how yours can be set to charge at cheaper times.",
      "Ask whether your electricity supply needs upgrading, and who arranges it with the network operator.",
    ],
    faqs: [
      {
        q: "Can I get a grant for a home charge point?",
        a: "Government grants are now mainly for people who live in flats or rent. Check GOV.UK for the current rules.",
      },
      {
        q: "What certificate should I get?",
        a: "An electrical installation certificate for the new circuit, and confirmation that the work has been notified under Building Regulations.",
      },
    ],
    reviewed: REVIEWED,
  },
  electrical: {
    lead: "Rewires, new consumer units, extra sockets and lighting, and electrical safety checks.",
    checks: [
      "A lot of electrical work, such as a new circuit, a consumer unit or work in a bathroom, must meet Building Regulations. An electrician registered with a government-authorised scheme can certify it.",
      "Ask for an electrical installation certificate (or a minor works certificate for small jobs) when the work is done.",
      "For a rewire, ask what making good is included: plastering and decorating are often extra.",
    ],
    faqs: [
      {
        q: "How do I know if my electrician is registered?",
        a: "Search the Electrical Competent Person register online, which covers the government-authorised schemes such as NICEIC and NAPIT.",
      },
      {
        q: "How often should my electrics be checked?",
        a: "A common recommendation for owner-occupied homes is every ten years, or when you move in. Landlords in England must have them checked at least every five years.",
      },
    ],
    reviewed: REVIEWED,
  },
  insulation: {
    lead: "Loft, cavity wall and other insulation to make your home warmer and cheaper to heat.",
    checks: [
      "Cavity wall insulation isn't suitable for every wall. Ask how the installer has checked yours, including for damp and exposure to wind-driven rain.",
      "Cavity wall insulation should come with an independent long-term guarantee, such as one from the Installation Assurance Authority (formerly CIGA).",
      "Some mortgage lenders and surveyors are cautious about spray foam insulation under roofs. Check with your lender before having it fitted.",
    ],
    faqs: [
      {
        q: "How much loft insulation do I need?",
        a: "The common recommendation for mineral wool loft insulation is a depth of about 270mm. Ask the installer to check what you have now.",
      },
      {
        q: "Can I get insulation paid for?",
        a: "Some households qualify for government-funded schemes. Check GOV.UK, and be wary of cold callers offering free insulation.",
      },
    ],
    reviewed: REVIEWED,
  },
  kitchens: {
    lead: "New fitted kitchens, from design to installation.",
    checks: [
      "Any gas work, such as fitting a gas hob, must by law be done by a Gas Safe registered engineer.",
      "New electrical circuits must meet Building Regulations, so ask who does the electrics and how it's certified.",
      "Get a written quote that lists what's included: removal of the old kitchen, worktops, appliances, tiling, plastering and decorating.",
    ],
    faqs: [
      {
        q: "Do I need Building Regulations approval for a new kitchen?",
        a: "Not for replacing units, but some work in a kitchen does: new electrical circuits, gas work, and removing or altering walls.",
      },
      {
        q: "Who should I buy my kitchen from?",
        a: "Some specialists design, supply and fit; others fit a kitchen you've bought. Either works. Make sure it's clear who's responsible if something is wrong.",
      },
    ],
    reviewed: REVIEWED,
  },
  bathrooms: {
    lead: "New bathrooms, en suites and wet rooms.",
    checks: [
      "Electrical work in a bathroom must meet Building Regulations, so ask who does it and how it's certified.",
      "Any gas work, such as moving a boiler, must by law be done by a Gas Safe registered engineer.",
      "For a wet room or walk-in shower, ask how the floor and walls will be waterproofed.",
    ],
    faqs: [
      {
        q: "Does a bathroom need an extractor fan?",
        a: "Building Regulations require ventilation in new or altered bathrooms, usually an extractor fan. Ask your fitter what they recommend.",
      },
      {
        q: "Can I keep my existing tiles or fittings?",
        a: "Sometimes. Tell the specialist what you'd like to keep when they quote, so it's included in the price.",
      },
    ],
    reviewed: REVIEWED,
  },
  "gardens-driveways": {
    lead: "Driveways, patios, fencing and garden landscaping.",
    checks: [
      "A new or replacement driveway in a front garden usually needs planning permission if it's larger than five square metres and water runs off onto the road. Permeable surfaces, or draining into the garden, usually avoid this.",
      "A new dropped kerb needs your council's permission.",
      "Fences, walls and gates over two metres high, or over one metre next to a road, usually need planning permission.",
    ],
    faqs: [
      {
        q: "What's a permeable driveway?",
        a: "A surface that lets rainwater soak through, such as gravel, permeable block paving or porous asphalt, or a hard surface that drains into a lawn or border.",
      },
      {
        q: "Who is responsible for the fence between me and my neighbour?",
        a: "Your property deeds may say. If they don't, agree it with your neighbour before work starts.",
      },
    ],
    reviewed: REVIEWED,
  },
  flooring: {
    lead: "Wood, laminate, vinyl, tiles and carpets, supplied and fitted.",
    checks: [
      "Ask how the fitter will check and prepare the floor underneath, including levelling and checking for damp.",
      "If you have underfloor heating, check the flooring is suitable for it.",
      "Get a written quote that says what's included: lifting old flooring, underlay, trims and trimming doors.",
    ],
    faqs: [
      {
        q: "Does wood flooring need time before fitting?",
        a: "Many wood floors need to settle in the room for a few days before fitting. Follow the manufacturer's instructions, and ask your fitter.",
      },
      {
        q: "Can new flooring go over the old floor?",
        a: "Sometimes, if the old floor is flat and sound. Your fitter can tell you after they've looked at it.",
      },
    ],
    reviewed: REVIEWED,
  },
  plumbing: {
    lead: "Boilers, radiators, central heating, and plumbing installations and repairs.",
    checks: [
      "Any work on gas boilers, gas fires or gas pipes must by law be done by a Gas Safe registered engineer. Check the register online and ask to see their ID card.",
      "A new boiler must be registered under Building Regulations. The engineer normally does this, and you should receive a certificate.",
      "Oil boilers and tanks are usually fitted by OFTEC-registered technicians.",
    ],
    faqs: [
      {
        q: "How do I check a gas engineer is registered?",
        a: "Search the Gas Safe Register online, and check their ID card shows they're qualified for the type of gas work they're doing.",
      },
      {
        q: "Should I repair or replace my boiler?",
        a: "It depends on its age, condition and the cost of parts. Ask the engineer to explain the options and costs of each.",
      },
    ],
    reviewed: REVIEWED,
  },
  "painting-decorating": {
    lead: "Painting inside and out, wallpapering, and spraying kitchens and uPVC.",
    checks: [
      "Paint in homes built before the 1970s may contain lead. Ask how the decorator will deal with old paint before sanding or burning it off.",
      "Ask what preparation is included: filling, sanding, priming and the number of coats.",
      "For outside work, ask who arranges any access equipment or scaffolding.",
    ],
    faqs: [
      {
        q: "Can uPVC windows and doors be painted?",
        a: "Yes, with the right preparation and paint, usually sprayed. Ask the specialist which products they use and how long they guarantee the finish.",
      },
      {
        q: "Who supplies the paint?",
        a: "Either can. Agree it in the quote, along with the colours and finish, so there are no surprises.",
      },
    ],
    reviewed: REVIEWED,
  },
  plastering: {
    lead: "Skimming, re-plastering, ceilings, coving and external render.",
    checks: [
      "Renewing the render on more than a quarter of an outside wall usually needs Building Regulations approval, which may mean adding insulation.",
      "Ask whether walls need re-plastering or just a skim coat, and why.",
      "New plaster needs time to dry before decorating. Ask how long, and how to seal it before painting.",
    ],
    faqs: [
      {
        q: "What's the difference between skimming and re-plastering?",
        a: "Skimming adds a thin finishing coat over sound plaster. Re-plastering removes old, loose or damaged plaster and replaces it.",
      },
      {
        q: "How long before I can paint new plaster?",
        a: "Often a few days to a few weeks, depending on thickness and conditions. Your plasterer can advise.",
      },
    ],
    reviewed: REVIEWED,
  },
  "carpentry-joinery": {
    lead: "Doors, staircases, skirting, fitted wardrobes and built-in storage.",
    checks: [
      "New staircases must meet Building Regulations for steepness, headroom and handrails.",
      "Fire doors only work if they're fitted correctly, to the manufacturer's instructions. Ask about the fitter's experience with them.",
      "Agree the materials and finish in writing, and whether painting or staining is included.",
    ],
    faqs: [
      {
        q: "Do I need fire doors?",
        a: "Usually in loft conversions, homes with three or more storeys, between a house and an integral garage, and in flats. Building control or your fitter can advise.",
      },
      {
        q: "Bespoke or off the shelf?",
        a: "Bespoke joinery fits awkward spaces exactly; ready-made units are often cheaper. Ask the specialist which suits your space.",
      },
    ],
    reviewed: REVIEWED,
  },
  roofline: {
    lead: "New fascias, soffits, bargeboards, gutters and downpipes.",
    checks: [
      "Some older soffits and boards, mostly fitted before 2000, contain asbestos. Ask how the installer will check before removing them.",
      "Ask whether the new boards will cover the old ones or replace them, and how the roof's edge and ventilation will be dealt with.",
      "Ask who arranges any scaffolding or access equipment.",
    ],
    faqs: [
      {
        q: "Should new fascias go over the old boards?",
        a: "Capping over old boards can work if the timber is sound. Rotten timber should be replaced. Ask the installer what they've found.",
      },
      {
        q: "Do I need permission for new guttering?",
        a: "Not usually for like-for-like replacement. Listed buildings and conservation areas may have restrictions.",
      },
    ],
    reviewed: REVIEWED,
  },
  stoves: {
    lead: "Wood burners, multi-fuel and gas stoves, flue liners and fireplaces.",
    checks: [
      "Fitting a wood burner or other solid fuel stove must meet Building Regulations. A HETAS-registered installer can certify this; otherwise building control approves it.",
      "Gas stoves and fires must by law be fitted by a Gas Safe registered engineer.",
      "A carbon monoxide alarm is required when a new stove or fire is fitted.",
      "Parts of the North East are smoke control areas. Check with your council which stoves and fuels you can use.",
    ],
    faqs: [
      {
        q: "Can I have a wood burner in a smoke control area?",
        a: "Only an appliance approved for smoke control areas, or using authorised smokeless fuel. Your council can tell you if you're in one.",
      },
      {
        q: "Do I need a flue liner?",
        a: "Often, especially in an older chimney. The installer should inspect the chimney and explain what's needed.",
      },
    ],
    reviewed: REVIEWED,
  },
  "damp-proofing": {
    lead: "Rising and penetrating damp, condensation, rot and cellar waterproofing.",
    checks: [
      "Get the cause diagnosed before you pay for treatment. Many damp problems come from condensation, leaks or blocked gutters rather than rising damp.",
      "Ask for a written survey report that explains the cause, with readings and photos.",
      "Check what any guarantee covers and for how long, and whether it's insurance-backed.",
    ],
    faqs: [
      {
        q: "How do I know what kind of damp I have?",
        a: "Condensation usually shows as mould on cold walls and windows; penetrating damp as patches after rain; rising damp as a tide mark low on ground-floor walls. A survey confirms which.",
      },
      {
        q: "Who should do a damp survey?",
        a: "Someone qualified to diagnose damp, such as a surveyor who is a member of the Property Care Association. Ask whether they'll recommend work they also sell.",
      },
    ],
    reviewed: REVIEWED,
  },
  "drainage-groundworks": {
    lead: "Drains, soakaways, underground water pipes, septic tanks and groundworks.",
    checks: [
      "Find out who's responsible first. Drains and sewers shared with neighbours or outside your boundary are usually your water company's.",
      "New drains usually need Building Regulations approval, and a new connection to a public sewer needs the water company's permission.",
      "Replacing an underground water supply pipe must meet the Water Fittings Regulations. A WaterSafe-approved contractor can certify the work.",
    ],
    faqs: [
      {
        q: "Who pays to fix a blocked drain?",
        a: "Usually you, if the drain only serves your home and is within your boundary. If it's shared or outside your boundary, it's usually your water company. Contact them first.",
      },
      {
        q: "Does my septic tank need replacing?",
        a: "Septic tanks that discharge straight into a river or stream must be replaced or upgraded under the general binding rules in England. Check GOV.UK or ask a specialist.",
      },
    ],
    reviewed: REVIEWED,
  },
  "security-systems": {
    lead: "Burglar alarms, CCTV, smart doorbells and security lighting.",
    checks: [
      "If you'd like the police to respond to your alarm, it must be fitted and monitored by a company approved by NSI or SSAIB.",
      "If your CCTV or doorbell camera captures anywhere outside your property, data protection law applies. The ICO has guidance for home users.",
      "New electrical circuits must meet Building Regulations, so ask how they'll be certified.",
    ],
    faqs: [
      {
        q: "Can I put CCTV on my house?",
        a: "Yes. If it records beyond your boundary, such as the street or a neighbour's garden, you must follow data protection law. Point cameras at your own property where you can.",
      },
      {
        q: "Wired or wireless alarm?",
        a: "Both work well. Wireless is quicker to fit with less disruption; wired needs fewer battery changes. Ask which suits your home.",
      },
    ],
    reviewed: REVIEWED,
  },
};

/** Questions on every service page, after the service-specific ones. */
export function sharedFaqs(name: string): Faq[] {
  return [
    {
      q: `How many ${name.toLowerCase()} specialists will contact me?`,
      a: "You choose: one, two or three. We only introduce the number you ask for, and you see who they are before anyone gets in touch.",
    },
    {
      q: "Is it free?",
      a: "Yes. Our service is free for homeowners. Specialists pay us a fee for introductions.",
    },
  ];
}
