import type { Journey } from '@/types'

export const JOURNEYS: Journey[] = [
  {
    id: 'universe', title: 'Understand the Universe', color: '#8ec5ff', promise: 'From the four forces to the fate of everything.',
    objectives: ['Explain why gravity shapes the cosmos', 'Predict how stars live and die from their mass', 'Describe the evidence for dark matter and cosmic expansion'],
    prerequisites: 'None. Comfort with simple ratios helps.',
    steps: [
      { concept: 'fundamental-forces', why: 'Meet the four interactions everything is built on.' }, { concept: 'gravity', why: 'The weakest force, and the architect of large structures.' },
      { concept: 'stars', why: 'Where gravity meets nuclear fusion.' }, { concept: 'galaxies', why: 'Stars gather, and something unseen holds them.' },
      { concept: 'black-holes', why: 'What happens when gravity wins outright.' }, { concept: 'cosmology', why: 'The whole system, and how it changes.' },
    ],
    practice: ['Put a planet into a stable orbit in the Gravity Laboratory', 'Build the brightest star that still allows complex life', 'Flatten a galaxy’s rotation curve with a dark halo'],
    final: {
      intro: 'Each question needs ideas from more than one step.',
      questions: [
        { q: 'A star orbits an invisible object once a year at about Earth’s distance from the Sun. The unseen object must have a mass of about…', o: [['one solar mass or somewhat less', 'Right. Same distance and period mean the same total mass as our own system.'], ['one Earth mass', 'That could not hold a star in such an orbit.'], ['a million solar masses', 'The period would be about nine hours.']] },
        { q: 'We see a galaxy with no blue stars, moving away rapidly. The best conclusion is that…', o: [['it has formed few stars recently, and it is far away', 'Right. Colour gives age, redshift gives distance.'], ['it is young and near', 'Young galaxies have blue stars, and near ones recede slowly.'], ['its stars are moving too fast to see', 'Recession shifts light but does not hide a class of stars.']] },
        { q: 'Which would be the strongest challenge to dark matter?', o: [['A modified gravity law that explains rotation, lensing, clusters and the microwave background together', 'Right. It would have to match all lines of evidence.'], ['One galaxy with a falling rotation curve', 'Some variation is expected.'], ['The fact that it is invisible', 'It is defined by not interacting with light.']] },
        { q: 'Why is there an iron limit in the cores of massive stars?', o: [['Fusing iron absorbs energy, so pressure support fails', 'Right. Strong force and electric repulsion are balanced best near iron.'], ['Iron is too heavy to move', 'Weight is not the issue. Binding energy is.'], ['Iron blocks light', 'Many elements do. The core loses its energy source.']] },
      ],
    },
  },
  {
    id: 'thinker', title: 'Become a Better Thinker', color: '#d9a8ff', promise: 'Learn how your mind works, then work with it.',
    objectives: ['Plan study that lasts', 'Recognise and counter common biases', 'Decide well under uncertainty', 'See feedback loops behind stubborn problems'],
    prerequisites: 'None.',
    steps: [
      { concept: 'learning', why: 'Start with how practice changes the brain.' }, { concept: 'memory', why: 'Make what you learn stay.' }, { concept: 'biases', why: 'See where intuition reliably goes wrong.' },
      { concept: 'critical-thinking', why: 'Turn doubt into a method.' }, { concept: 'decision-making', why: 'Act well when you cannot be sure.' }, { concept: 'systems-thinking', why: 'Look beyond single causes.' },
    ],
    practice: ['Schedule five reviews that keep 60% recall after 60 days', 'Work through three scenarios in the Decision Laboratory', 'Calm a delayed feedback loop'],
    final: {
      intro: 'Realistic situations. Look for the idea underneath.',
      questions: [
        { q: 'Your team has a run of three good months after a new meeting format. What should you conclude?', o: [['Little yet; compare with earlier variation or with other teams', 'Right. Chance and other causes come first.'], ['The format works', 'You have ruled out neither chance nor other changes.'], ['The format does not work', 'The evidence does not show that either.']] },
        { q: 'You keep forgetting the names of new colleagues. The best plan is…', o: [['to recall them after an hour, a day and a few days', 'Right. Spaced retrieval.'], ['to read the list ten times tonight', 'Massed rereading fades fast.'], ['to accept that you have a bad memory', 'Technique matters more than talent here.']] },
        { q: 'A new road is built to relieve traffic, and two years later it is jammed again. The systems view is…', o: [['faster travel attracted more drivers: a feedback loop', 'Right. The structure restored the jam.'], ['the road was badly built', 'It may be well built and still fill up.'], ['drivers are irrational', 'Each one made a reasonable choice.']] },
        { q: 'A rare-event alarm is 99% accurate, and the event occurs on 1 day in 1,000. When it rings, the event is happening with a probability of about…', o: [['9%', 'Right. About 1 true alarm to 10 false ones.'], ['99%', 'That ignores the base rate.'], ['50%', 'False alarms still dominate.']] },
      ],
    },
  },
  {
    id: 'business', title: 'Understand Business', color: '#f2d58c', promise: 'From one happy customer to a company that lasts.',
    objectives: ['Explain where value comes from and how it is shared', 'Calculate break-even, lifetime value and best price', 'Keep operations flowing and choose a position to defend'],
    prerequisites: 'Percentages and simple formulas.',
    steps: [
      { concept: 'value-creation', why: 'Everything starts with a problem worth solving.' }, { concept: 'customers', why: 'Who has the problem, and will they stay?' }, { concept: 'products', why: 'How a solution spreads.' },
      { concept: 'pricing', why: 'Dividing the value created.' }, { concept: 'revenue-costs', why: 'Does it add up?' }, { concept: 'marketing', why: 'Reach people without overspending.' },
      { concept: 'operations', why: 'Deliver, every time.' }, { concept: 'strategy', why: 'Stay ahead when others copy you.' },
    ],
    practice: ['Run the Business Simulator for a year without running out of cash', 'Find the best price for a product that costs $14', 'Serve 20 customers an hour in 6 minutes each'],
    final: {
      intro: 'You run a small meal-kit company. Decide.',
      questions: [
        { q: 'Kits sell at $40 and cost $25. Winning a customer costs $90, and the average one orders 5 times. Should you expand advertising?', o: [['No, each new customer loses about $15', 'Right. 5 × $15 = $75, which is less than $90.'], ['Yes, each order makes $15', 'Compare all orders with the cost of winning the customer.'], ['Yes, revenue per customer is $200', 'Revenue is not margin.']] },
        { q: 'Which single improvement helps most here?', o: [['Raising orders per customer from 5 to 8', 'Right. Value goes up to $120, above $90.'], ['Raising ad spending by half', 'It multiplies the loss.'], ['A new logo', 'It is unlikely to change these numbers.']] },
        { q: 'Your packing line runs at 96% of capacity and deliveries are late. You should first…', o: [['add packing capacity or smooth out arrivals', 'Right. Waiting explodes near full use.'], ['push for 100% use', 'It would lengthen the queue.'], ['take more orders', 'It adds load at the bottleneck.']] },
        { q: 'A large rival copies your kits at a lower price. The most lasting reply is…', o: [['serving one group, such as people with allergies, better than anyone', 'Right. Focus and know-how are hard to copy.'], ['matching their price', 'They can probably endure it longer.'], ['copying their adverts', 'It makes you more alike.']] },
      ],
    },
  },
  {
    id: 'mechanical', title: 'Master Mechanical Engineering', color: '#ffb88a', promise: 'From a push on a cart to a product people use.',
    objectives: ['Analyse forces and choose materials', 'Design gear trains and simple mechanisms', 'Take a part from parametric model to production'],
    prerequisites: 'Basic algebra.',
    steps: [
      { concept: 'forces-motion', why: 'What makes things move.' }, { concept: 'materials', why: 'What things are made of, and when they fail.' }, { concept: 'machine-elements', why: 'The standard vocabulary of machines.' },
      { concept: 'gears', why: 'Trading speed for torque.' }, { concept: 'cad', why: 'Designs that rebuild themselves.' }, { concept: 'manufacturing', why: 'Making one, then a million.' }, { concept: 'product-design', why: 'Making the right thing.' },
    ],
    practice: ['Design a gear train with a 4:1 reduction', 'Carry 50 kN with less than 1.2 kg of metal', 'Rebuild a bracket to meet stiffness and weight limits'],
    final: {
      intro: 'You are designing a hand-cranked lifting device.',
      questions: [
        { q: 'A person can crank with 10 N·m. The drum needs 60 N·m. You need a gear reduction of at least…', o: [['about 6:1, and a little more for losses', 'Right. Friction takes its share.'], ['6:1 exactly', 'With losses this falls just short.'], ['1:6', 'That would raise speed and lower torque.']] },
        { q: 'The frame flexes too much but is far from yielding. You should…', o: [['make its section deeper', 'Right. Stiffness follows the cube of depth.'], ['use a higher-strength steel', 'Its stiffness is the same.'], ['drill holes to spread stress', 'Holes reduce stiffness.']] },
        { q: 'You plan 100 units first, maybe 50,000 later. For the housing you should…', o: [['machine or print now, and design so it can be moulded later', 'Right. Low setup now, low unit cost later.'], ['buy the mould now', 'It pays only if demand proves real.'], ['machine all 50,000', 'The cost per part stays high.']] },
        { q: 'With 6:1 gearing, lifting the load 1 m takes, compared with a direct drum,…', o: [['six times as much cranking', 'Right. Work is conserved.'], ['the same cranking', 'Force gained is paid for in distance.'], ['a sixth of the cranking', 'It is the other way round.']] },
      ],
    },
  },
]
