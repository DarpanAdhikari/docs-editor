import type { PageSettings } from "@/lib/document";

export interface DocumentTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  /** Hex accent used on the template gallery card. */
  accent: string;
  /** Suggested document title when the template is used. */
  defaultTitle: string;
  pageSettings?: Partial<PageSettings>;
  html: string;
}

const SERIF = "font-family:'Lora',Georgia,serif;";
const PLAYFAIR = "font-family:'Playfair Display',Georgia,serif;";
const SANS = "font-family:'Inter',Arial,sans-serif;";
const MONO = "font-family:'Roboto Mono',monospace;";
const OSWALD = "font-family:'Oswald',Arial,sans-serif;";
const CAVEAT = "font-family:'Caveat',cursive;";
const DEVANAGARI_SERIF = "font-family:'Noto Serif Devanagari','Lora',Georgia,serif;";

function taskList(items: Array<{ text: string; checked?: boolean }>): string {
  const rows = items
    .map(
      ({ text, checked = false }) =>
        `<li data-type="taskItem" data-checked="${checked ? "true" : "false"}">` +
        `<label><input type="checkbox"${checked ? ' checked="checked"' : ""}><span></span></label>` +
        `<div><p>${text}</p></div></li>`,
    )
    .join("");
  return `<ul data-type="taskList">${rows}</ul>`;
}

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: "letter",
    name: "Personal Letter",
    description: "Warm, classic letter layout with a serif typeface.",
    category: "Letters",
    accent: "#2563eb",
    defaultTitle: "Letter",
    pageSettings: { marginMm: 22, background: "#ffffff" },
    html: `
      <h1 style="text-align: right;"><span style="${SERIF}font-weight: 700; color: #1e293b;">Alex Morgan</span></h1>
      <p style="text-align: right;"><span style="${SANS}font-size: 13px; color: #64748b;">12 Lakeside Road, Kathmandu, Nepal</span><br><span style="${SANS}font-size: 13px; color: #64748b;">alex@example.com · +977 98-0000-0000</span></p>
      <p><span style="${SANS}color: #64748b;">September 14, 2026</span></p>
      <p><strong>Mr. Samir Karki</strong><br>Hiring Manager<br>Northstar Studio<br>Lalitpur, Nepal</p>
      <p>Dear Mr. Karki,</p>
      <p>Thank you for the opportunity to introduce myself. I am writing to express my interest in the design position advertised on your website. With five years of experience in brand identity and editorial design, I am confident I can contribute to the thoughtful work your studio is known for.</p>
      <p>In my current role I lead a small team that produces campaigns for education and non-profit clients. I enjoy turning complex ideas into clear, human-centred visual stories, and I care deeply about accessible, well-crafted typography.</p>
      <p>I have attached my portfolio and résumé for your consideration. I would welcome the chance to speak with you about how my experience could support Northstar Studio’s upcoming projects.</p>
      <p>Thank you for your time and consideration.</p>
      <p>Sincerely,</p>
      <p><span style="${CAVEAT}font-size: 28px; color: #1e293b;">Alex Morgan</span></p>
    `,
  },
  {
    id: "business-letter",
    name: "Business Letter",
    description: "Formal company letterhead with a clear subject line.",
    category: "Letters",
    accent: "#0f766e",
    defaultTitle: "Business Letter",
    pageSettings: { marginMm: 20, background: "#ffffff" },
    html: `
      <p><span style="${OSWALD}font-size: 24px; color: #0f766e; letter-spacing: 0.04em;">NORTHSTAR STUDIO</span></p>
      <p><span style="${SANS}font-size: 12px; color: #64748b;">Baluwatar, Kathmandu 44600, Nepal · hello@northstar.example · northstar.example</span></p>
      <hr>
      <p><span style="${SANS}font-size: 13px; color: #64748b;">September 14, 2026</span></p>
      <p><strong>Ms. Priya Shrestha</strong><br>Operations Director<br>Everest Logistics<br>Kathmandu, Nepal</p>
      <p><strong>Subject: Proposal for Annual Brand Refresh</strong></p>
      <p>Dear Ms. Shrestha,</p>
      <p>Following our conversation last week, we are pleased to submit our proposal for Everest Logistics’ annual brand refresh. The engagement covers brand strategy, a refreshed visual identity, and a practical rollout kit for your internal teams.</p>
      <p>Our approach is collaborative and evidence-led. We begin with a short discovery workshop, test directions with your customers and staff, then refine a single system that works across print, digital, and vehicle livery.</p>
      <ul>
        <li><strong>Discovery &amp; strategy</strong> - workshop, interviews, and brand positioning.</li>
        <li><strong>Identity design</strong> - logo refinement, colour, typography, and motion rules.</li>
        <li><strong>Rollout toolkit</strong> - templates, signage guidelines, and staff training.</li>
      </ul>
      <p>The project will take ten weeks, with checkpoints at the end of each phase. We are happy to walk through the timeline and investment on a call this week.</p>
      <p>We look forward to working with you.</p>
      <p>Yours sincerely,</p>
      <p><strong>Northstar Studio</strong><br>Design Director</p>
    `,
  },
  {
    id: "resume-classic",
    name: "Classic Resume",
    description: "A clean single-column résumé recruiters can scan quickly.",
    category: "Resumes",
    accent: "#334155",
    defaultTitle: "Resume",
    pageSettings: { marginMm: 18, background: "#ffffff" },
    html: `
      <h1 style="text-align: center;"><span style="${SERIF}font-weight: 700; color: #1e293b;">JOHN DOE</span></h1>
      <p style="text-align: center;"><span style="${SANS}font-size: 13px; color: #64748b;">Designer · Kathmandu, Nepal · john@example.com · +977 98-0000-0000 · linkedin.com/in/johndoe</span></p>
      <hr>
      <h2><span style="${SANS}color: #1e293b;">Professional Summary</span></h2>
      <p>Product designer with six years of experience shaping digital services for education, finance, and civic technology. I pair research with careful systems thinking to ship products that are simple to use and easy to maintain.</p>
      <h2><span style="${SANS}color: #1e293b;">Experience</span></h2>
      <p><strong>Senior Product Designer</strong> - Northstar Studio, Lalitpur<br><em>2022 - Present</em></p>
      <ul>
        <li>Led end-to-end design for a learning platform used by 40,000 students.</li>
        <li>Built a shared component library that cut design-to-development handoff time by 35%.</li>
        <li>Mentored two junior designers and introduced structured critique rituals.</li>
      </ul>
      <p><strong>Product Designer</strong> - Hillside Labs, Kathmandu<br><em>2019 - 2022</em></p>
      <ul>
        <li>Designed onboarding and billing flows for a subscription fintech product.</li>
        <li>Ran usability testing with rural and first-time smartphone users.</li>
        <li>Partnered with engineering to define accessible UI patterns.</li>
      </ul>
      <h2><span style="${SANS}color: #1e293b;">Education</span></h2>
      <p><strong>BFA, Communication Design</strong> - Kathmandu University<br><em>2015 - 2019</em></p>
      <h2><span style="${SANS}color: #1e293b;">Skills</span></h2>
      <ul>
        <li>Product strategy, user research, interaction design, design systems.</li>
        <li>Figma, Framer, HTML/CSS, accessibility (WCAG 2.2).</li>
        <li>Facilitation, prototyping, and clear written communication.</li>
      </ul>
    `,
  },
  {
    id: "resume-swiss",
    name: "Swiss Resume",
    description: "Bold grid-inspired typography with an editorial feel.",
    category: "Resumes",
    accent: "#dc2626",
    defaultTitle: "Resume",
    pageSettings: { marginMm: 18, background: "#ffffff" },
    html: `
      <p><span style="${OSWALD}font-size: 52px; line-height: 1; font-weight: 700; color: #111827;">MIRA<br>THAPA</span></p>
      <p><span style="${MONO}font-size: 12px; letter-spacing: 0.04em; color: #dc2626;">PRODUCT DESIGNER · KATHMANDU · MIRA@EXAMPLE.COM</span></p>
      <hr>
      <h2><span style="${OSWALD}font-size: 18px; letter-spacing: 0.08em; color: #111827;">PROFILE</span></h2>
      <p>Multidisciplinary designer focused on public-interest technology. I turn messy research into clear product direction, then work closely with engineers to ship details that hold up.</p>
      <h2><span style="${OSWALD}font-size: 18px; letter-spacing: 0.08em; color: #111827;">EXPERIENCE</span></h2>
      <p><strong>Lead Designer - Civic Works</strong><br><span style="${MONO}font-size: 12px; color: #dc2626;">2023 - PRESENT</span></p>
      <ul>
        <li>Designed a citizen feedback service across web and SMS.</li>
        <li>Established an accessible design system for three public agencies.</li>
      </ul>
      <p><strong>Designer - Field Notes</strong><br><span style="${MONO}font-size: 12px; color: #dc2626;">2020 - 2023</span></p>
      <ul>
        <li>Shipped research tools used by teams in seven countries.</li>
        <li>Introduced weekly prototyping sessions with product and engineering.</li>
      </ul>
      <h2><span style="${OSWALD}font-size: 18px; letter-spacing: 0.08em; color: #111827;">EDUCATION</span></h2>
      <p><strong>B.Des, Interaction Design</strong> - Ambedkar University<br><span style="${MONO}font-size: 12px; color: #dc2626;">2016 - 2020</span></p>
      <h2><span style="${OSWALD}font-size: 18px; letter-spacing: 0.08em; color: #111827;">SKILLS</span></h2>
      <p>Research · Facilitation · Systems design · Prototyping · Web accessibility · Figma · HTML/CSS</p>
    `,
  },
  {
    id: "resume-modern",
    name: "Modern Resume",
    description: "Colourful and friendly, with a strong personal summary.",
    category: "Resumes",
    accent: "#7c3aed",
    defaultTitle: "Resume",
    pageSettings: { marginMm: 18, background: "#ffffff" },
    html: `
      <h1><span style="${PLAYFAIR}font-weight: 700; color: #7c3aed;">Asha Rai</span></h1>
      <p><span style="${SANS}font-size: 14px; color: #475569;">Marketing strategist &amp; content lead</span></p>
      <p><span style="${SANS}font-size: 13px; color: #64748b;">Kathmandu, Nepal · asha@example.com · +977 98-0000-0000</span></p>
      <hr>
      <h2><span style="${PLAYFAIR}color: #7c3aed;">About me</span></h2>
      <p>I help mission-driven teams tell stories that people actually remember. My work sits at the intersection of research, writing, and campaign design, with a soft spot for clear explanations and thoughtful details.</p>
      <h2><span style="${PLAYFAIR}color: #7c3aed;">Experience</span></h2>
      <p><strong>Content Lead</strong> - Greenline Energy<br><em>2023 - Present</em></p>
      <ul>
        <li>Built a storytelling framework used across web, social, and investor materials.</li>
        <li>Grew organic newsletter readership from 2,000 to 18,000 subscribers.</li>
      </ul>
      <p><strong>Brand Writer</strong> - Studio Sājha<br><em>2020 - 2023</em></p>
      <ul>
        <li>Wrote campaigns for education and climate organisations across South Asia.</li>
        <li>Shaped a brand voice guide and trained staff in using it consistently.</li>
      </ul>
      <h2><span style="${PLAYFAIR}color: #7c3aed;">Skills</span></h2>
      <p>Editorial strategy · Copywriting · Campaign planning · Community research · Analytics · Workshops</p>
      <h2><span style="${PLAYFAIR}color: #7c3aed;">Education</span></h2>
      <p><strong>MA, Media Studies</strong> - Tribhuvan University · 2021</p>
    `,
  },
  {
    id: "essay",
    name: "Essay",
    description: "Academic paper with citation-ready structure.",
    category: "Academic",
    accent: "#0f766e",
    defaultTitle: "Essay",
    pageSettings: { marginMm: 25, background: "#ffffff" },
    html: `
      <h1 style="text-align: center;"><span style="${SERIF}font-weight: 700; color: #1e293b;">The Quiet Architecture of Public Space</span></h1>
      <p style="text-align: center;"><span style="${SANS}font-size: 13px; color: #64748b;">by Your Name · Department of Urban Studies · 2026</span></p>
      <hr>
      <p>Public spaces are often described through what they contain: parks, benches, markets, sidewalks. Yet the most important quality of a square or a street is harder to name. It is the sense that there is room to pause, to notice, and to decide where to go next. This essay argues that room to pause is not a luxury of good design but a basic condition for democratic life.</p>
      <h2><span style="${SERIF}color: #0f766e;">The edges tell the story</span></h2>
      <p>An urban edge becomes generous when it supports more than one kind of activity. A low wall can be a seat; a wide pavement can hold a bookstall and a conversation; a shaded corner can welcome people who are waiting. Designers who treat edges as transitions, not boundaries, create spaces where different lives can meet without being forced to interact.</p>
      <blockquote><p>“A city is not made of buildings; it is made of the doors and thresholds that connect them.”</p></blockquote>
      <h2><span style="${SERIF}color: #0f766e;">Evidence from everyday use</span></h2>
      <p>Observations from neighbourhoods in the Kathmandu Valley show that a handful of modest moves do most of the work. Trees provide shade and a shared reference point. Bench seating placed at the right angle invites conversation. Clean water and reliable lighting make people willing to stay after dark.</p>
      <p>These are not expensive interventions. Their power lies in their consistency and in the trust they build over time.</p>
      <h2><span style="${SERIF}color: #0f766e;">Conclusion</span></h2>
      <p>If public space is a measure of the quality of collective life, then our attention should go to the small, repeatable conditions that allow people to linger. Better places are rarely designed in a single stroke. They are built from many careful edges.</p>
      <h2><span style="${SERIF}color: #0f766e;">Works Cited</span></h2>
      <ul>
        <li>Author, A. Personal interview. 10 March 2026.</li>
        <li>Gehl, J. <em>Life Between Buildings</em>. Island Press, 2011.</li>
        <li>Whyte, W. H. <em>The Social Life of Small Urban Spaces</em>. Project for Public Spaces, 1980.</li>
      </ul>
    `,
  },
  {
    id: "newsletter",
    name: "Newsletter",
    description: "A branded update for teams, communities, or subscribers.",
    category: "Personal",
    accent: "#ea580c",
    defaultTitle: "Newsletter",
    pageSettings: { marginMm: 16, background: "#ffffff" },
    html: `
      <p><span style="${OSWALD}font-size: 30px; font-weight: 700; color: #ea580c;">THE QUARTERLY</span></p>
      <p><span style="${SANS}font-size: 12px; letter-spacing: 0.06em; color: #64748b;">ISSUE 08 · SEPTEMBER 2026 · NORTHSTAR STUDIO</span></p>
      <hr>
      <h1><span style="${PLAYFAIR}font-weight: 700; color: #1e293b;">Designing for the long view</span></h1>
      <p><span style="${SANS}font-size: 14px; color: #475569;">A letter from our studio about slower decisions, clearer systems, and what we learned this quarter.</span></p>
      <h2><span style="${PLAYFAIR}color: #ea580c;">What we’ve been working on</span></h2>
      <p>This quarter we spent time with teams building climate and education services. Our favourite projects were the ones where the brief started with a question instead of a deliverable.</p>
      <ul>
        <li>A service blueprint for a community library network.</li>
        <li>A visual identity refresh for a regional climate fund.</li>
        <li>Workshops on accessible document design with three public agencies.</li>
      </ul>
      <h2><span style="${PLAYFAIR}color: #ea580c;">A practice we recommend</span></h2>
      <p>Before choosing a solution, write down what would have to be true for it to work. Sharing those assumptions early makes it easier to test them cheaply and keeps the team honest about trade-offs.</p>
      <blockquote><p>Good design is not adding more. It is deciding what matters and giving it room.</p></blockquote>
      <h2><span style="${PLAYFAIR}color: #ea580c;">Reading and listening</span></h2>
      <ul>
        <li><strong>Read:</strong> <em>Thinking in Systems</em> by Donella Meadows.</li>
        <li><strong>Listen:</strong> episodes on civic technology and public-interest design.</li>
        <li><strong>Try:</strong> a 20-minute weekly critique with one clear question.</li>
      </ul>
      <p><span style="${CAVEAT}font-size: 26px; color: #ea580c;">Thanks for reading,</span><br><strong>The Northstar Team</strong></p>
    `,
  },
  {
    id: "report",
    name: "Report",
    description: "Structured business or research report with tables.",
    category: "Business",
    accent: "#1d4ed8",
    defaultTitle: "Report",
    pageSettings: { marginMm: 18, background: "#ffffff" },
    html: `
      <p><span style="${SANS}font-size: 12px; letter-spacing: 0.08em; color: #1d4ed8;">ANNUAL REPORT · 2026</span></p>
      <h1><span style="${SERIF}font-weight: 700; color: #1e293b;">Building services that last</span></h1>
      <p><span style="${SANS}font-size: 14px; color: #64748b;">Prepared by the Research &amp; Insights team · September 2026</span></p>
      <hr>
      <h2><span style="${SERIF}color: #1d4ed8;">Executive summary</span></h2>
      <p>This report summarises findings from a six-month study of how teams adopt new digital services. We interviewed 42 staff members and reviewed usage data from three pilot programmes. Adoption was strongest where training was embedded in daily work and where managers had a clear way to celebrate progress.</p>
      <h2><span style="${SERIF}color: #1d4ed8;">Key findings</span></h2>
      <ol>
        <li><strong>Clarity beats speed.</strong> Teams that began with a shared definition of success were twice as likely to report high confidence.</li>
        <li><strong>Practice matters.</strong> Short, regular practice sessions outperformed one-off launch events.</li>
        <li><strong>Feedback finds the gaps.</strong> Services with an easy feedback loop resolved issues 40% faster.</li>
      </ol>
      <h2><span style="${SERIF}color: #1d4ed8;">Participation by programme</span></h2>
      <table>
        <tbody>
          <tr><th>Programme</th><th>Participants</th><th>Completion</th></tr>
          <tr><td>Library services</td><td>1,240</td><td>78%</td></tr>
          <tr><td>Citizen feedback</td><td>860</td><td>71%</td></tr>
          <tr><td>Teacher tools</td><td>615</td><td>84%</td></tr>
        </tbody>
      </table>
      <h2><span style="${SERIF}color: #1d4ed8;">Recommendations</span></h2>
      <ul>
        <li>Embed short practice sessions into existing team meetings.</li>
        <li>Publish a simple monthly scorecard with one improvement target.</li>
        <li>Invite feedback through a channel staff already use daily.</li>
      </ul>
      <h2><span style="${SERIF}color: #1d4ed8;">Conclusion</span></h2>
      <p>Adoption is not a moment but a habit. The most successful programmes treated it as a set of small, repeatable practices supported by visible leadership. Our next phase will test a lighter training model with two partner teams.</p>
    `,
  },
  {
    id: "recipe",
    name: "Recipe",
    description: "Compact recipe card with ingredients checklist.",
    category: "Personal",
    accent: "#b45309",
    defaultTitle: "Recipe",
    pageSettings: { marginMm: 18, background: "#ffffff" },
    html: `
      <h1><span style="${PLAYFAIR}font-weight: 700; color: #b45309;">Strawberry Vanilla Pancakes</span></h1>
      <p><span style="${SANS}font-size: 13px; color: #64748b;">Ready in 20 minutes · Serves 4 · Easy</span></p>
      <hr>
      <h2><span style="${PLAYFAIR}color: #b45309;">Ingredients</span></h2>
      ${taskList([
        { text: "1½ cups all-purpose flour" },
        { text: "2 tablespoons sugar" },
        { text: "2 teaspoons baking powder" },
        { text: "1¼ cups milk" },
        { text: "1 egg" },
        { text: "1 teaspoon vanilla extract" },
        { text: "2 tablespoons melted butter" },
        { text: "1 cup fresh strawberries, sliced" },
      ])}
      <h2><span style="${PLAYFAIR}color: #b45309;">Preparation</span></h2>
      <ol>
        <li><strong>Whisk the dry ingredients.</strong> Combine flour, sugar, and baking powder in a large bowl.</li>
        <li><strong>Make the batter.</strong> Whisk milk, egg, vanilla, and melted butter together, then fold into the dry mix until just combined.</li>
        <li><strong>Cook.</strong> Heat a lightly greased pan over medium heat. Pour ¼ cup of batter per pancake and cook until bubbles form, then flip and cook one minute more.</li>
        <li><strong>Serve.</strong> Stack the pancakes with sliced strawberries and a spoonful of yogurt or cream.</li>
      </ol>
      <h2><span style="${PLAYFAIR}color: #b45309;">Tips</span></h2>
      <ul>
        <li>Do not overmix the batter - a few lumps keep the pancakes tender.</li>
        <li>Let the batter rest for five minutes before cooking.</li>
        <li>Swap strawberries for banana or blueberries if you prefer.</li>
      </ul>
    `,
  },
  {
    id: "invoice",
    name: "Invoice",
    description: "Clean invoice with an itemised table and payment notes.",
    category: "Business",
    accent: "#0f766e",
    defaultTitle: "Invoice",
    pageSettings: { marginMm: 16, background: "#ffffff" },
    html: `
      <p><span style="${OSWALD}font-size: 30px; font-weight: 700; color: #0f766e;">INVOICE</span></p>
      <p><strong>Northstar Studio</strong><br>Baluwatar, Kathmandu 44600<br>hello@northstar.example · +977 98-0000-0000</p>
      <hr>
      <table>
        <tbody>
          <tr><td><strong>Billed to</strong><br>Everest Logistics<br>Attn: Ms. Priya Shrestha<br>Kathmandu, Nepal</td><td><strong>Invoice no.</strong> NS-2026-014<br><strong>Issue date</strong> 14 Sep 2026<br><strong>Due date</strong> 14 Oct 2026</td></tr>
        </tbody>
      </table>
      <table>
        <tbody>
          <tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>
          <tr><td>Brand discovery workshop</td><td>1</td><td>25,000</td><td>25,000</td></tr>
          <tr><td>Visual identity design</td><td>1</td><td>60,000</td><td>60,000</td></tr>
          <tr><td>Rollout toolkit and training</td><td>1</td><td>18,000</td><td>18,000</td></tr>
        </tbody>
      </table>
      <p style="text-align: right;"><strong>Subtotal: NPR 103,000</strong><br>Tax (13%): NPR 13,390<br><strong>Total due: NPR 116,390</strong></p>
      <h2><span style="${SANS}color: #0f766e;">Payment notes</span></h2>
      <p>Please include the invoice number with your transfer. Payment is due within 30 days. For questions about this invoice, contact hello@northstar.example.</p>
      <p><span style="${SANS}font-size: 12px; color: #64748b;">Thank you for your business.</span></p>
    `,
  },
  {
    id: "meeting-notes",
    name: "Meeting Notes",
    description: "Agenda, decisions, and action items in one page.",
    category: "Business",
    accent: "#6366f1",
    defaultTitle: "Meeting notes",
    pageSettings: { marginMm: 18, background: "#ffffff" },
    html: `
      <p><span style="${MONO}font-size: 12px; letter-spacing: 0.06em; color: #6366f1;">MEETING NOTES</span></p>
      <h1><span style="${PLAYFAIR}font-weight: 700; color: #1e293b;">Product review - September</span></h1>
      <p><strong>Date:</strong> Monday, 14 September 2026 · <strong>Time:</strong> 10:00–11:00</p>
      <p><strong>Present:</strong> Asha Rai, John Doe, Mira Thapa, Samir Karki</p>
      <p><strong>Apologies:</strong> Priya Shrestha</p>
      <hr>
      <h2><span style="${SANS}color: #6366f1;">Agenda</span></h2>
      <ol>
        <li>Review onboarding completion data.</li>
        <li>Agree on the scope of the October release.</li>
        <li>Assign owners for open actions.</li>
      </ol>
      <h2><span style="${SANS}color: #6366f1;">Discussion</span></h2>
      <p>The team reviewed onboarding analytics. Completion improved by 12% after the new checklist was introduced. The remaining drop-off happens on the payment step, where users are unsure whether a card is required for the free trial.</p>
      <p>The group agreed to test a clarified trial message and move the pricing summary higher on the page.</p>
      <h2><span style="${SANS}color: #6366f1;">Decisions</span></h2>
      <ul>
        <li>October release scope is limited to onboarding fixes and billing copy.</li>
        <li>The experiment will run for three weeks before we review results.</li>
        <li>Any new requests will be considered for the November cycle.</li>
      </ul>
      <h2><span style="${SANS}color: #6366f1;">Action items</span></h2>
      ${taskList([
        { text: "Draft the new trial message - Asha - by 18 Sep" },
        { text: "Set up experiment tracking - John - by 20 Sep" },
        { text: "Share weekly results in the product channel - Mira - every Friday" },
        { text: "Book the next review meeting - Samir - by 21 Sep" },
      ])}
      <h2><span style="${SANS}color: #6366f1;">Next meeting</span></h2>
      <p>Monday, 12 October 2026, at 10:00. Agenda: experiment results and November planning.</p>
    `,
  },
];

export function getTemplateById(id: string): DocumentTemplate | undefined {
  return DOCUMENT_TEMPLATES.find((template) => template.id === id);
}

export const TEMPLATE_CATEGORIES = [
  "All",
  ...new Set(DOCUMENT_TEMPLATES.map((template) => template.category)),
];

export { DEVANAGARI_SERIF };
