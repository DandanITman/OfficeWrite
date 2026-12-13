import type { AppSettings } from './types';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  accentColor: '#2563eb',
  defaultSaveLocation: '',
  defaultFontFamily: 'Calibri',
  defaultFontSize: 11,
  autoSaveIntervalMs: 30000,
  spellCheckEnabled: true,
  language: 'en-US',
  authorName: 'You',
  grammarCheckEnabled: true,
  autoCorrectEnabled: true,
  showFormattingMarks: false,
  showRuler: true,
  recentEmoji: [],
};

/**
 * Templates are stored as TipTap document JSON, which is unreadable written out
 * by hand at this volume. The builders below cover the handful of node shapes
 * the catalogue needs. Every attribute they set - textAlign, styleId, shading,
 * spacing - is one the ParagraphFormatting extension already understands, so a
 * template only ever puts the document in a state the ribbon can also reach.
 */

type Mark = { type: string; attrs?: Record<string, unknown> };
type TextNode = { type: 'text'; text: string; marks?: Mark[] };
type Block = { type: string; text?: string; marks?: Mark[]; attrs?: Record<string, unknown>; content?: Block[] };

type ParagraphAttrs = {
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  styleId?: string;
  spaceBefore?: number;
  spaceAfter?: number;
  shading?: string;
  borderColor?: string;
  borderSides?: string;
  lineHeight?: string;
  indentLevel?: number;
  firstLineIndent?: number;
};

/** A run of text, optionally bold, italic or underlined. */
function t(text: string, ...marks: Array<'bold' | 'italic' | 'underline'>): TextNode {
  if (marks.length === 0) return { type: 'text', text };
  return { type: 'text', text, marks: marks.map((type) => ({ type })) };
}

/**
 * A paragraph. Called with no text it is a blank line - which these templates
 * use in the conventional way, as the spacing between blocks.
 */
function p(text = '', attrs: ParagraphAttrs = {}): Block {
  const node: Block = { type: 'paragraph' };
  if (Object.keys(attrs).length > 0) node.attrs = attrs;
  if (text) node.content = [t(text)];
  return node;
}

/** A paragraph of mixed runs, for the label-then-blank lines these forms lean on. */
function rich(attrs: ParagraphAttrs, ...runs: TextNode[]): Block {
  const node: Block = { type: 'paragraph', content: runs };
  if (Object.keys(attrs).length > 0) node.attrs = attrs;
  return node;
}

function h(level: 1 | 2 | 3, text: string, attrs: ParagraphAttrs = {}): Block {
  return { type: 'heading', attrs: { level, ...attrs }, content: [t(text)] };
}

function items(type: 'bulletList' | 'orderedList', list: string[]): Block {
  return {
    type,
    content: list.map((text) => ({
      type: 'listItem',
      content: [p(text)],
    })),
  };
}

const ul = (...list: string[]) => items('bulletList', list);
const ol = (...list: string[]) => items('orderedList', list);

/** An unchecked checklist, the shape a task-list template opens in. */
function checklist(...list: string[]): Block {
  return {
    type: 'taskList',
    content: list.map((text) => ({
      type: 'taskItem',
      attrs: { checked: false },
      content: [p(text)],
    })),
  };
}

const hr = (): Block => ({ type: 'horizontalRule' });

/** A table with a header row. Cells hold a single paragraph. */
function table(header: string[], ...rows: string[][]): Block {
  const row = (cells: string[], cellType: 'tableHeader' | 'tableCell'): Block => ({
    type: 'tableRow',
    content: cells.map((text) => ({ type: cellType, content: [p(text)] })),
  });
  return {
    type: 'table',
    content: [row(header, 'tableHeader'), ...rows.map((cells) => row(cells, 'tableCell'))],
  };
}

/**
 * The categories the template gallery filters by. They mirror the buckets a
 * word processor's template picker is expected to have, so someone arriving
 * with "I need to write a cover letter" finds it without reading every card.
 */
export const TEMPLATE_CATEGORIES = [
  'Basic',
  'Business',
  'Creative',
  'Resumes and Cover Letters',
  'Letters',
  'Education',
  'Flyers',
  'Cards',
  'Holiday',
  'Personal',
] as const;

export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];

export interface Template {
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  /** Extra search terms, for words people type that the name does not contain. */
  keywords: string[];
  /** The same accent used by headings and table headers in the document. */
  accent?: string;
  content: { type: 'doc'; content: Block[] };
}

const doc = (...content: Block[]) => ({ type: 'doc' as const, content });

const TEMPLATE_CONTENT: Template[] = [
  {
    id: 'blank',
    name: 'Blank Document',
    description: 'Start with an empty page',
    category: 'Basic',
    keywords: ['empty', 'new', 'plain'],
    content: doc(p()),
  },

  // ---------------------------------------------------------------- Business

  {
    id: 'letter',
    name: 'Business Letter',
    description: 'Formal letter with date and signature block',
    category: 'Business',
    keywords: ['formal', 'correspondence', 'block format'],
    content: doc(
      h(1, '[Your Name]'),
      p('[Your Address] · [Email] · [Phone]', { styleId: 'subtitle' }),
      p('[Date]'),
      p('[Recipient name and title]'),
      p('[Organisation] · [Address]'),
      rich({ spaceBefore: 14, spaceAfter: 14 }, t('Re: ', 'bold'), t('[Subject of your letter]')),
      p('Dear [Recipient],'),
      p('[State the purpose of your letter in one or two sentences.]'),
      p('[Add the facts, dates or context the reader needs. Keep one idea in each paragraph.]'),
      p('[Close with the action you are requesting and a date for a response.]'),
      p('Sincerely,'),
      p('[Your Name]'),
    ),
  },
  {
    id: 'report',
    name: 'Simple Report',
    description: 'Report with title and sections',
    category: 'Business',
    keywords: ['summary', 'findings', 'document'],
    content: doc(
      h(1, 'Report Title'),
      p('[Team or organisation] · [Author] · [Date]', { styleId: 'subtitle' }),
      rich({ shading: '#eff6ff', borderColor: '#24536c', spaceBefore: 12, spaceAfter: 18 }, t('Key finding  ', 'bold'), t('[The result your reader should remember.]')),
      h(2, 'Introduction'),
      p('[Define the question, scope and evidence behind this report.]'),
      h(2, 'Summary'),
      p('[Explain what the evidence shows and why it matters.]'),
      h(2, 'Findings'),
      ul('[Finding supported by a number or source.]', '[Finding and its practical effect.]'),
      h(2, 'Recommended next steps'),
      table(['Action', 'Owner', 'Due'], ['[Next step]', '[Name]', '[Date]']),
    ),
  },
  {
    id: 'memo',
    name: 'Business Memo',
    description: 'Internal memo with a To / From / Subject header block',
    category: 'Business',
    keywords: ['memorandum', 'internal', 'announcement', 'notice'],
    content: doc(
      h(1, 'Memorandum'),
      p('', { borderColor: '#2f5496', borderSides: 'bottom', spaceAfter: 12 }),
      rich({}, t('To: ', 'bold'), t('[Recipient or team]')),
      rich({}, t('From: ', 'bold'), t('[Your name and title]')),
      rich({}, t('Date: ', 'bold'), t('[Date]')),
      rich({}, t('Subject: ', 'bold'), t('[One line that says what this is about]')),
      p('', { borderColor: '#2f5496', borderSides: 'bottom', spaceAfter: 12 }),
      h(2, 'Purpose'),
      p('State in one or two sentences what you are asking the reader to know or do.'),
      h(2, 'Background'),
      p('Give only the context the reader needs to act. Leave the rest out.'),
      h(2, 'What happens next'),
      ul(
        'Action, owner, and the date it is due.',
        'Action, owner, and the date it is due.',
      ),
      p(),
      p('Questions? Reach me at [email] or [phone].'),
    ),
  },
  {
    id: 'agenda',
    name: 'Meeting Agenda',
    description: 'Timed agenda with topics, owners and desired outcomes',
    category: 'Business',
    keywords: ['meeting', 'schedule', 'topics', 'standup'],
    content: doc(
      h(1, 'Meeting Agenda'),
      p('[Meeting name] · [Date] · [Start time – end time]', { styleId: 'subtitle' }),
      rich({}, t('Location: ', 'bold'), t('[Room or link]')),
      rich({}, t('Attendees: ', 'bold'), t('[Names]')),
      rich({}, t('Goal: ', 'bold'), t('[What this meeting has to produce]')),
      p(),
      h(2, 'Topics'),
      table(
        ['Time', 'Topic', 'Lead', 'Outcome wanted'],
        ['0:00', 'Welcome and goal for the meeting', '[Name]', 'Shared context'],
        ['0:05', '[Topic]', '[Name]', '[Decision, update or discussion]'],
        ['0:20', '[Topic]', '[Name]', '[Decision, update or discussion]'],
        ['0:40', 'Actions and owners', '[Name]', 'Everyone knows their next step'],
      ),
      p(),
      h(2, 'Come prepared to'),
      ul('[Read this beforehand]', '[Bring these numbers]'),
      h(2, 'Parking lot'),
      p('Anything raised that deserves its own meeting goes here.'),
    ),
  },
  {
    id: 'minutes',
    name: 'Meeting Minutes',
    description: 'Record of decisions, discussion and follow-up actions',
    category: 'Business',
    keywords: ['meeting', 'notes', 'record', 'action items'],
    content: doc(
      h(1, 'Meeting Minutes'),
      p('[Meeting name] · [Date]', { styleId: 'subtitle' }),
      rich({}, t('Present: ', 'bold'), t('[Names]')),
      rich({}, t('Apologies: ', 'bold'), t('[Names]')),
      rich({}, t('Minutes by: ', 'bold'), t('[Your name]')),
      p(),
      h(2, 'Decisions made'),
      ol('[Decision, and who made the call]', '[Decision, and who made the call]'),
      h(2, 'Discussion'),
      h(3, '[Topic]'),
      p('What was raised, what the options were, and where it landed.'),
      h(3, '[Topic]'),
      p('What was raised, what the options were, and where it landed.'),
      h(2, 'Action items'),
      table(
        ['Action', 'Owner', 'Due'],
        ['[What needs doing]', '[Name]', '[Date]'],
        ['[What needs doing]', '[Name]', '[Date]'],
      ),
      p(),
      h(2, 'Next meeting'),
      p('[Date, time and the one thing it must cover.]'),
    ),
  },
  {
    id: 'proposal',
    name: 'Project Proposal',
    description: 'Problem, approach, timeline and budget, in that order',
    category: 'Business',
    keywords: ['pitch', 'plan', 'scope', 'statement of work'],
    content: doc(
      h(1, '[Project name]'),
      p('Proposal prepared for [client or sponsor] by [your name], [date]', {
        styleId: 'subtitle',
      }),
      h(2, 'Summary'),
      p(
        'One paragraph a busy reader could stop after: what the problem is, what you propose, and what it costs.',
      ),
      h(2, 'The problem'),
      p('Describe the current situation and what it is costing in time, money or risk.'),
      h(2, 'Proposed approach'),
      ol(
        '[Phase one - what gets done and what it produces]',
        '[Phase two - what gets done and what it produces]',
        '[Phase three - what gets done and what it produces]',
      ),
      h(2, 'Timeline'),
      table(
        ['Milestone', 'Deliverable', 'Date'],
        ['[Milestone]', '[What you hand over]', '[Date]'],
        ['[Milestone]', '[What you hand over]', '[Date]'],
      ),
      p(),
      h(2, 'Budget'),
      table(
        ['Item', 'Basis', 'Cost'],
        ['[Item]', '[Hours × rate, or fixed fee]', '[Amount]'],
        ['[Item]', '[Hours × rate, or fixed fee]', '[Amount]'],
        ['Total', '', '[Amount]'],
      ),
      p(),
      h(2, 'Out of scope'),
      p('Name the things this proposal does not cover, so nobody assumes them.'),
      h(2, 'Next step'),
      p('Say exactly what you need from the reader and by when.'),
    ),
  },
  {
    id: 'invoice',
    name: 'Invoice',
    description: 'Line-item invoice with totals and payment terms',
    category: 'Business',
    keywords: ['bill', 'billing', 'payment', 'freelance', 'receipt'],
    content: doc(
      h(1, 'Invoice', { textAlign: 'right' }),
      p('Invoice #[0001] · [Date]', { textAlign: 'right', styleId: 'subtitle' }),
      p('[Your business name]', { spaceBefore: 12 }),
      p('[Street address] · [City, State ZIP]'),
      p('[email@address.com] · [(000) 000-0000]'),
      p(),
      rich({}, t('Bill to: ', 'bold'), t('[Client name]')),
      p('[Client address]'),
      rich({}, t('Due: ', 'bold'), t('[Date]')),
      p(),
      table(
        ['Description', 'Qty', 'Rate', 'Amount'],
        ['[Work performed]', '[0]', '[0.00]', '[0.00]'],
        ['[Work performed]', '[0]', '[0.00]', '[0.00]'],
        ['[Work performed]', '[0]', '[0.00]', '[0.00]'],
        ['Subtotal', '', '', '[0.00]'],
        ['Tax', '', '[0%]', '[0.00]'],
        ['Total due', '', '', '[0.00]'],
      ),
      p(),
      h(2, 'Payment'),
      p('[Bank details, payment link, or cheque instructions.]'),
      p('Payment is due within [30] days. Thank you for your business.', {
        styleId: 'subtitle',
      }),
    ),
  },
  {
    id: 'statusreport',
    name: 'Weekly Status Report',
    description: 'Progress, next steps and blockers on one page',
    category: 'Business',
    keywords: ['update', 'progress', 'weekly', 'standup', 'project'],
    content: doc(
      h(1, 'Weekly Status'),
      p('[Project or team] · Week of [date]', { styleId: 'subtitle' }),
      rich({}, t('Overall: ', 'bold'), t('[On track / at risk / off track] - one sentence why.')),
      p(),
      h(2, 'Done this week'),
      ul('[Finished thing, with the number that proves it]', '[Finished thing]'),
      h(2, 'Planned for next week'),
      ul('[Next thing, and who owns it]', '[Next thing, and who owns it]'),
      h(2, 'Blockers'),
      ul('[What is stuck, who can unstick it, and by when]'),
      h(2, 'Numbers'),
      table(
        ['Metric', 'Last week', 'This week', 'Target'],
        ['[Metric]', '[0]', '[0]', '[0]'],
        ['[Metric]', '[0]', '[0]', '[0]'],
      ),
    ),
  },
  {
    id: 'newsletter',
    name: 'Newsletter',
    description: 'Masthead, lead story and short items for a team or club',
    category: 'Business',
    keywords: ['bulletin', 'update', 'company', 'club', 'email'],
    content: doc(
      p('[ORGANISATION NAME]', {
        textAlign: 'center',
        styleId: 'subtitle',
        spaceAfter: 0,
      }),
      h(1, 'The [Newsletter Name]', { textAlign: 'center' }),
      p('Issue [00] · [Month Year]', { textAlign: 'center', styleId: 'subtitle' }),
      hr(),
      h(2, '[Lead story headline]'),
      p(
        'Open with the news itself, not a wind-up. Two or three short paragraphs is the whole story; anything longer belongs on its own page.',
      ),
      p('Write the second paragraph here.'),
      h(2, 'In brief'),
      ul(
        '[Short item - one sentence each]',
        '[Short item]',
        '[Short item]',
      ),
      h(2, 'Dates for the diary'),
      table(
        ['Date', 'What', 'Where'],
        ['[Date]', '[Event]', '[Place]'],
        ['[Date]', '[Event]', '[Place]'],
      ),
      p(),
      hr(),
      p('Got something for the next issue? Send it to [email] by [date].', {
        textAlign: 'center',
        styleId: 'subtitle',
      }),
    ),
  },

  {
    id: 'projectbrief',
    name: 'Project Brief',
    description: 'A focused project overview with success measures, scope and owners',
    category: 'Business',
    keywords: ['office', 'kickoff', 'overview', 'scope', 'stakeholders', 'team'],
    content: doc(
      p('PROJECT BRIEF', { styleId: 'subtitle' }),
      h(1, '[Project name]'),
      p('[Team] · [Project lead] · Updated [date]', { styleId: 'subtitle' }),
      rich({ shading: '#edf5f7', borderColor: '#24536c' }, t('The outcome  ', 'bold'), t('[What will be different when this project succeeds.]')),
      h(2, 'Why now'),
      p('[The problem, who it affects and the cost of leaving it unresolved.]'),
      h(2, 'Success measures'),
      table(['Measure', 'Today', 'Target'], ['[Metric]', '[Baseline]', '[Target and date]'], ['[Metric]', '[Baseline]', '[Target and date]']),
      h(2, 'Scope and boundaries'),
      table(['Included', 'Not included'], ['[Deliverable or activity]', '[Explicit exclusion]'], ['[Deliverable or activity]', '[Explicit exclusion]']),
      h(2, 'Milestones and ownership'),
      table(['Milestone', 'Owner', 'Due'], ['Kickoff and agreement', '[Name]', '[Date]'], ['First review', '[Name]', '[Date]'], ['Delivery and handover', '[Name]', '[Date]']),
      h(2, 'Risks and decisions needed'),
      ul('[Risk or dependency] · [Mitigation] · [Owner]', '[Decision needed] · [Decision maker] · [Date]'),
    ),
  },
  {
    id: 'decisionlog',
    name: 'Decision Log',
    description: 'A decision record with alternatives, rationale and a review date',
    category: 'Business',
    keywords: ['office', 'decisions', 'record', 'rationale', 'options', 'approval'],
    content: doc(
      p('DECISION RECORD · [001]', { styleId: 'subtitle' }),
      h(1, '[Decision to make]'),
      table(['Owner', 'Status', 'Decision date'], ['[Name]', '[Proposed / agreed / superseded]', '[Date]']),
      h(2, 'Context'), p('[What triggered this decision, and what constraints must it respect?]'),
      h(2, 'Options considered'),
      table(['Option', 'Benefits', 'Tradeoffs'], ['[Option A]', '[Benefits]', '[Costs or risks]'], ['[Option B]', '[Benefits]', '[Costs or risks]'], ['Keep the current approach', '[Benefits]', '[Costs or risks]']),
      h(2, 'Decision and rationale'),
      rich({ shading: '#edf5f7', borderColor: '#24536c' }, t('We will  ', 'bold'), t('[Selected approach and the evidence behind it.]')),
      h(2, 'Implementation'),
      checklist('[Action] · [Owner] · [Due]', '[Communicate the decision] · [Owner] · [Due]'),
      h(2, 'Review'), p('[Review date or trigger] · [What would cause us to revisit this decision?]'),
    ),
  },
  {
    id: 'handover',
    name: 'Project Handover',
    description: 'Transfer ownership with open work, contacts and a first-week checklist',
    category: 'Business',
    keywords: ['office', 'transition', 'leave', 'onboarding', 'operations', 'handoff'],
    content: doc(
      p('HANDOVER NOTES', { styleId: 'subtitle' }), h(1, '[Project or role]'),
      p('From [name] to [name] · Effective [date]', { styleId: 'subtitle' }),
      h(2, 'At a glance'),
      table(['Current position', 'Next deadline', 'First priority'], ['[Status]', '[Date and deliverable]', '[Action]']),
      h(2, 'Open work'),
      table(['Work item', 'Next action', 'Owner / due'], ['[Item]', '[Action and context]', '[Name] / [Date]'], ['[Item]', '[Action and context]', '[Name] / [Date]']),
      h(2, 'People and resources'),
      table(['Contact or resource', 'Use it for'], ['[Name and contact]', '[Responsibility]'], ['[Document or folder link]', '[What it contains]'], ['[System access contact]', '[How to request access; never list passwords]']),
      h(2, 'Watch points'), ul('[Risk, escalation route and current mitigation.]'),
      h(2, 'First-week checklist'),
      checklist('Confirm access to the required systems.', 'Meet the key contacts and review the next deadline.', 'Agree ownership of every open action.'),
      rich({ spaceBefore: 16 }, t('Handover accepted by: ', 'bold'), t('[Name] · [Date]')),
    ),
  },
  {
    id: 'procedure',
    name: 'Standard Operating Procedure',
    description: 'Repeatable instructions with checks, exceptions and document control',
    category: 'Business',
    keywords: ['office', 'sop', 'process', 'instructions', 'operations', 'workflow', 'checklist'],
    content: doc(
      p('STANDARD OPERATING PROCEDURE', { styleId: 'subtitle' }), h(1, '[Process name]'),
      table(['Document ID', 'Owner', 'Version / review'], ['[SOP-001]', '[Team or name]', '[1.0] / [Date]']),
      h(2, 'Purpose and scope'), p('[What this process achieves, when to use it and who performs it.]'),
      h(2, 'Before you start'), checklist('[Required input, permission or material.]', '[Safety or quality check before proceeding.]'),
      h(2, 'Procedure'),
      table(['Step', 'Action', 'Check before continuing'], ['1', '[Action beginning with a verb]', '[Expected result]'], ['2', '[Action beginning with a verb]', '[Expected result]'], ['3', '[Action beginning with a verb]', '[Expected result]']),
      h(2, 'Exceptions and escalation'),
      table(['If this happens', 'Do this'], ['[Exception]', '[Recovery or escalation contact]'], ['[Missing information]', '[Where to get it]']),
      h(2, 'Completion record'), p('[Where to record completion, what evidence to retain and who to notify.]'),
      rich({ spaceBefore: 16 }, t('Approved by: ', 'bold'), t('[Name and date]')),
    ),
  },
  {
    id: 'creativebrief',
    name: 'Creative Brief',
    description: 'Align a creative project around its audience, message and deliverables',
    category: 'Creative',
    keywords: ['design', 'campaign', 'brand', 'studio', 'client', 'marketing'],
    content: doc(
      p('STUDIO / CREATIVE BRIEF', { styleId: 'subtitle' }), h(1, '[Make something that matters]'),
      p('[Client or brand] · [Campaign] · [Date]', { styleId: 'subtitle' }),
      rich({ shading: '#f6f0e9', borderColor: '#875136' }, t('The assignment  ', 'bold'), t('[One sentence describing what we are making and why.]')),
      h(2, 'Who we are speaking to'), p('[Audience, their current belief and the change we want to create.]'),
      h(2, 'The message'), p('[The single idea to communicate.]'),
      table(['Make it feel', 'Avoid'], ['[Three useful tone words]', '[Cliches, references or approaches to avoid]']),
      h(2, 'Deliverables'),
      table(['Asset', 'Format / channel', 'Due'], ['[Primary asset]', '[Dimensions, length or placement]', '[Date]'], ['[Supporting asset]', '[Format]', '[Date]']),
      h(2, 'Creative guardrails'), ul('[Brand elements or required wording.]', '[Budget, accessibility and production constraints.]'),
      h(2, 'Review and approval'), p('[Who gives consolidated feedback, when reviews happen and who approves the final work.]'),
    ),
  },
  {
    id: 'casestudy',
    name: 'Portfolio Case Study',
    description: 'Tell the story of your work through the challenge, choices and results',
    category: 'Creative',
    keywords: ['portfolio', 'design', 'project', 'photography', 'writer', 'results'],
    content: doc(
      p('SELECTED WORK / [YEAR]', { styleId: 'subtitle' }), h(1, '[Project title]'),
      p('[A short line describing the transformation.]', { styleId: 'subtitle' }),
      table(['Client', 'Your role', 'Duration'], ['[Name or industry]', '[Responsibilities]', '[Timeframe]']),
      h(2, 'The challenge'), p('[The starting point, the audience and the problem to solve.]'),
      h(2, 'The insight'),
      rich({ shading: '#f6f0e9', borderColor: '#875136' }, t('[The observation that changed your approach.]')),
      h(2, 'The work'),
      ol('[Research or exploration: what you learned.]', '[Key creative decision: why you made it.]', '[Execution: how the idea became a finished piece.]'),
      p('[Insert a finished-work image here, then replace this line with its caption.]', { styleId: 'subtitle' }),
      h(2, 'The impact'),
      table(['Outcome', 'Evidence'], ['[Result]', '[Metric, feedback or observed change]'], ['[Result]', '[Evidence]']),
      h(2, 'Reflection and credits'), p('[What you would take into the next project. Name collaborators and clarify your contribution.]'),
    ),
  },
  {
    id: 'editorialcalendar',
    name: 'Editorial Calendar',
    description: 'Plan a week of content with channels, owners and review checkpoints',
    category: 'Creative',
    keywords: ['content', 'social media', 'publishing', 'marketing', 'writer', 'schedule'],
    content: doc(
      p('CONTENT PLAN', { styleId: 'subtitle' }), h(1, 'A week of good stories'),
      p('[Brand or publication] · Week of [date]', { styleId: 'subtitle' }),
      rich({ shading: '#f6f0e9', borderColor: '#875136' }, t('This week’s focus  ', 'bold'), t('[Theme, audience need or campaign objective.]')),
      h(2, 'Publishing schedule'),
      table(['Day / channel', 'Story and format', 'Owner / status'], ['Mon · [Channel]', '[Headline] / [Format]', '[Name] / [Draft]'], ['Tue · [Channel]', '[Headline] / [Format]', '[Name] / [Review]'], ['Wed · [Channel]', '[Headline] / [Format]', '[Name] / [Planned]'], ['Thu · [Channel]', '[Headline] / [Format]', '[Name] / [Planned]'], ['Fri · [Channel]', '[Headline] / [Format]', '[Name] / [Planned]']),
      h(2, 'Production checklist'), checklist('Confirm sources, permissions and image credits.', 'Review copy, links and accessible image descriptions.', 'Agree approvals and publication times.'),
      h(2, 'Ideas to develop'), ul('[Idea] · [Audience question it answers]', '[Idea] · [Source or collaborator]'),
      h(2, 'End-of-week review'), p('[What connected with readers, what did not, and one change for next week.]'),
    ),
  },
  {
    id: 'storyoutline',
    name: 'Story Outline',
    description: 'Build a short story around character, conflict and meaningful scene turns',
    category: 'Creative',
    keywords: ['fiction', 'writing', 'novel', 'screenplay', 'author', 'plot'],
    content: doc(
      p('WRITING NOTEBOOK', { styleId: 'subtitle' }), h(1, '[Working title]'),
      p('[Genre] · [Audience] · [Target length]', { styleId: 'subtitle' }),
      rich({ shading: '#f6f0e9', borderColor: '#875136' }, t('The premise  ', 'bold'), t('[Someone wants something, but something stands in the way.]')),
      h(2, 'The character at the centre'),
      table(['Wants', 'Needs', 'Stands to lose'], ['[External goal]', '[Internal change]', '[Stakes]']),
      h(2, 'World and atmosphere'), p('[Setting, time, point of view and a few concrete sensory details.]'),
      h(2, 'Story movement'),
      table(['Beat', 'What happens', 'What changes'], ['Opening', '[Ordinary world and disruption]', '[Question or need]'], ['Complication', '[A choice makes things harder]', '[Cost or discovery]'], ['Turning point', '[The hardest choice]', '[New understanding]'], ['Ending', '[Consequence of the choice]', '[What remains different]']),
      h(2, 'Scenes to write'), ol('[Scene goal] · [Conflict] · [Turn]', '[Scene goal] · [Conflict] · [Turn]'),
      h(2, 'Lines and images to keep'), p('[A piece of dialogue, an image or a detail you do not want to lose.]'),
    ),
  },

  // ------------------------------------------ Resumes and Cover Letters

  {
    id: 'resume',
    name: 'Resume',
    description: 'A classic graduate resume with education, experience and achievements',
    category: 'Resumes and Cover Letters',
    keywords: ['cv', 'job', 'application', 'classic', 'graduate'],
    content: doc(
      h(1, '[Your Name]', { textAlign: 'center' }),
      p('[City, State] · [Email] · [Phone] · [Portfolio or profile]', { textAlign: 'center', styleId: 'subtitle' }),
      h(2, 'Education'),
      rich({}, t('[University or college]', 'bold'), t(' · [City, State]')),
      p('[Degree and field of study] · [Graduation month and year]'),
      p('[Relevant coursework, honours or a project that supports your application.]'),
      h(2, 'Experience'),
      rich({}, t('[Position title]', 'bold'), t(' · [Organisation] · [City, State]')),
      p('[Month Year – Month Year]', { styleId: 'subtitle' }),
      ul(
        '[Action you took] that achieved [result], measured by [number or evidence].',
        '[Problem you solved] using [skill or method], leading to [outcome].',
        '[Contribution to the team] and [its effect on the work].',
      ),
      h(2, 'Leadership & Activities'),
      rich({}, t('[Role]', 'bold'), t(' · [Organisation] · [Month Year – Month Year]')),
      ul('[What you organised or contributed] and [the result for the group].'),
      h(2, 'Skills & Interests'),
      rich({}, t('Technical: ', 'bold'), t('[Software, tools and methods relevant to the role]')),
      rich({}, t('Languages: ', 'bold'), t('[Language and proficiency]')),
      rich({}, t('Interests: ', 'bold'), t('[Two or three specific interests]')),
    ),
  },
  {
    id: 'resume-modern',
    name: 'Skills-First Resume',
    description: 'Leads with a summary and skills, for career changers',
    category: 'Resumes and Cover Letters',
    keywords: ['cv', 'functional', 'career change', 'job', 'modern'],
    content: doc(
      h(1, 'YOUR NAME', { textAlign: 'center' }),
      p('[Job title you are applying for]', { textAlign: 'center', styleId: 'subtitle' }),
      p('[City, State] • [email@address.com] • [(000) 000-0000] • [portfolio or profile]', {
        textAlign: 'center',
      }),
      hr(),
      h(2, 'Summary'),
      p(
        '[Your profession or specialism] with [experience] in [field]. Bringing [transferable skill] and a record of [specific achievement] to [target role].',
      ),
      h(2, 'Core Skills'),
      table(
        ['Skill area', 'Skill area', 'Skill area'],
        ['[Skill]', '[Skill]', '[Skill]'],
        ['[Skill]', '[Skill]', '[Skill]'],
      ),
      p(),
      h(2, 'Selected Achievements'),
      ul(
        '[Result, with the number and the timeframe that make it real.]',
        '[Result, with the number and the timeframe that make it real.]',
        '[Result, with the number and the timeframe that make it real.]',
      ),
      h(2, 'Experience'),
      rich({}, t('[Job Title]', 'bold'), t(' - [Company], [City]. [Month Year – Month Year]')),
      ul('[What you owned, and what changed because of it.]'),
      rich({}, t('[Job Title]', 'bold'), t(' - [Company], [City]. [Month Year – Month Year]')),
      ul('[What you owned, and what changed because of it.]'),
      h(2, 'Education & Certifications'),
      p('[Degree or certificate], [Institution], [Year]'),
    ),
  },
  {
    id: 'coverletter',
    name: 'Cover Letter',
    description: 'Three-paragraph letter tied to one specific job',
    category: 'Resumes and Cover Letters',
    keywords: ['job', 'application', 'hiring', 'letter'],
    content: doc(
      p('[Your Name]'),
      p('[City, State] • [email@address.com] • [(000) 000-0000]'),
      p(),
      p('[Date]'),
      p(),
      p('[Hiring manager name]'),
      p('[Company name]'),
      p('[Company address]'),
      p(),
      p('Dear [Hiring manager name],'),
      p(),
      p(
        'The [role] at [company] interests me because [specific connection to the work]. My experience in [relevant area] would help your team [contribution tied to the role].',
      ),
      p(),
      p(
        'At [organisation], I [action that demonstrates a required skill]. This resulted in [measurable outcome]. That experience has prepared me to [responsibility named in the job description].',
      ),
      p(),
      p(
        'I value [specific aspect of the company or its work] and would welcome the opportunity to discuss how I could contribute to [team or goal]. You can reach me at [email or phone].',
      ),
      p(),
      p('Thank you for your time.'),
      p(),
      p('Sincerely,'),
      p('[Your Name]'),
    ),
  },
  {
    id: 'thankyou',
    name: 'Interview Thank-You Note',
    description: 'Short follow-up to send within a day of an interview',
    category: 'Resumes and Cover Letters',
    keywords: ['follow up', 'interview', 'note', 'email', 'job'],
    content: doc(
      h(1, '[Your Name]'),
      p('[Date]'),
      p(),
      p('Dear [Interviewer name],'),
      p(),
      p(
        'Thank you for taking the time to talk with me about the [role] on [day]. I enjoyed hearing about [something specific they said].',
      ),
      p(),
      p(
        'Our conversation about [topic] made me more interested, not less. [Add the one thing you wish you had said, or a short answer you have improved on reflection.]',
      ),
      p(),
      p(
        'I would be glad to send over [work sample, references, anything promised]. Please let me know if anything else would help.',
      ),
      p(),
      p('Best regards,'),
      p('[Your Name]'),
      p('[email@address.com] • [(000) 000-0000]'),
    ),
  },

  // ----------------------------------------------------------------- Letters

  {
    id: 'resignation',
    name: 'Resignation Letter',
    description: 'Brief, gracious notice with a clear last working day',
    category: 'Letters',
    keywords: ['quit', 'notice', 'leaving', 'two weeks', 'job'],
    content: doc(
      p('[Your Name]'),
      p('[Your Address]'),
      p(),
      p('[Date]'),
      p(),
      p('[Manager name]'),
      p('[Company name]'),
      p(),
      p('Dear [Manager name],'),
      p(),
      p(
        'I am writing to give notice of my resignation from my position as [job title] at [company]. My last working day will be [date], which gives [notice period] as required.',
      ),
      p(),
      p(
        'Thank you for the opportunity. [Name one thing you genuinely valued - a project, a skill you gained, a person you learned from.]',
      ),
      p(),
      p(
        'I will do what I can to hand over smoothly. I am happy to document [responsibilities] and help brief whoever takes them on.',
      ),
      p(),
      p('With thanks,'),
      p('[Your Name]'),
    ),
  },
  {
    id: 'recommendation',
    name: 'Letter of Recommendation',
    description: 'Reference letter with a specific example and a clear endorsement',
    category: 'Letters',
    keywords: ['reference', 'endorsement', 'recommend', 'student', 'employee'],
    content: doc(
      p('[Your Name], [Your Title]'),
      p('[Organisation] • [email@address.com] • [(000) 000-0000]'),
      p(),
      p('[Date]'),
      p(),
      p('To the [admissions committee / hiring manager / whom it may concern],'),
      p(),
      p(
        'I am pleased to recommend [name] for [role, programme or award]. I have known [name] for [length of time] as their [manager, teacher, supervisor], during which they [one-line summary of what they did for you].',
      ),
      p(),
      p(
        'The clearest example I can give is [situation]. [Name] [what they did], and the result was [outcome, with a number if you have one]. It showed me [the quality this demonstrates].',
      ),
      p(),
      p(
        '[Second short paragraph on how they work with other people - that is usually what the reader cannot tell from the application itself.]',
      ),
      p(),
      p(
        'I recommend [name] without reservation. Please contact me at [email] or [phone] if it would help to discuss this further.',
      ),
      p(),
      p('Sincerely,'),
      p('[Your Name]'),
      p('[Your Title]'),
    ),
  },
  {
    id: 'complaint',
    name: 'Complaint Letter',
    description: 'States the problem, the evidence and the remedy you want',
    category: 'Letters',
    keywords: ['refund', 'dispute', 'customer service', 'formal', 'issue'],
    content: doc(
      p('[Your Name]'),
      p('[Your Address] • [email@address.com] • [(000) 000-0000]'),
      p(),
      p('[Date]'),
      p(),
      p('[Company name] - Customer Relations'),
      p('[Company address]'),
      p(),
      rich({}, t('Re: ', 'bold'), t('[Order, account or reference number]')),
      p(),
      p('Dear Sir or Madam,'),
      p(),
      p(
        'On [date] I [bought / was billed for / arranged] [product or service] at [place or through channel]. [State plainly what went wrong.]',
      ),
      p(),
      rich({}, t('What I have already done: ', 'bold'), t('[calls, dates, names, reference numbers].')),
      rich({}, t('What I am enclosing: ', 'bold'), t('[receipt, photographs, prior correspondence].')),
      p(),
      p(
        'To resolve this I am asking for [refund, replacement, repair, specific amount]. I would appreciate a reply by [date, usually 14 days].',
      ),
      p(),
      p('Yours faithfully,'),
      p('[Your Name]'),
    ),
  },

  // --------------------------------------------------------------- Education

  {
    id: 'essay',
    name: 'Academic Essay',
    description: 'Double-spaced essay with indented paragraphs and a Works Cited page',
    category: 'Education',
    keywords: ['mla', 'paper', 'school', 'college', 'assignment', 'citation'],
    content: doc(
      p('[Your Name]', { lineHeight: '2' }),
      p('[Instructor Name]', { lineHeight: '2' }),
      p('[Course]', { lineHeight: '2' }),
      p('[Day Month Year]', { lineHeight: '2' }),
      p('[Title of Your Essay]', { textAlign: 'center', lineHeight: '2' }),
      p(
        'Open with the specific thing you are going to argue about, not with a definition or a sweeping claim about history. End this paragraph with your thesis: one sentence a reader could disagree with.',
        { lineHeight: '2', firstLineIndent: 48 },
      ),
      p(
        'Each body paragraph makes one point. State it, support it with evidence, quote or cite the source, then explain how the evidence proves the point - that last step is the one students skip.',
        { lineHeight: '2', firstLineIndent: 48 },
      ),
      p(
        'Deal with the strongest objection to your thesis rather than the weakest. Saying why it does not sink your argument is what makes the argument credible.',
        { lineHeight: '2', firstLineIndent: 48 },
      ),
      p(
        'Close by saying what follows from the argument. Do not simply restate the introduction in different words.',
        { lineHeight: '2', firstLineIndent: 48 },
      ),
      { type: 'pageBreak' },
      p('Works Cited', { textAlign: 'center', lineHeight: '2' }),
      p('[Author Last, First]. [Title of Book]. [Publisher], [Year].', { lineHeight: '2', indentLevel: 4 / 3, firstLineIndent: -48 }),
      p(
        '[Author Last, First]. "[Title of Article]." [Journal], vol. [0], no. [0], [Year], pp. [00–00].',
        { lineHeight: '2', indentLevel: 4 / 3, firstLineIndent: -48 },
      ),
    ),
  },
  {
    id: 'lessonplan',
    name: 'Lesson Plan',
    description: 'Objectives, timing, materials and assessment for one lesson',
    category: 'Education',
    keywords: ['teaching', 'class', 'school', 'curriculum', 'teacher'],
    content: doc(
      h(1, 'Lesson Plan'),
      p('[Subject] · [Year or grade] · [Date] · [Length]', { styleId: 'subtitle' }),
      h(2, 'Learning objectives'),
      p('By the end of this lesson students will be able to:'),
      ul(
        '[Verb the students can be seen doing - identify, compare, calculate, explain.]',
        '[A second objective, if the lesson genuinely has one.]',
      ),
      h(2, 'Materials'),
      ul('[Handout, equipment, slides, text]'),
      h(2, 'Lesson sequence'),
      table(
        ['Time', 'What the teacher does', 'What students do'],
        ['5 min', 'Starter that surfaces prior knowledge', 'Answer on whiteboards'],
        ['15 min', '[Direct instruction - the new idea]', '[Take notes, ask questions]'],
        ['20 min', '[Guided practice, circulating]', '[Work in pairs on the task]'],
        ['10 min', '[Set the independent task]', '[Work alone]'],
        ['5 min', 'Exit question', 'Answer the exit question'],
      ),
      p(),
      h(2, 'Assessment'),
      p('How you will know they learned it - the exit question, the task, the marking criteria.'),
      h(2, 'Differentiation'),
      ul(
        'Support: [scaffold, sentence starters, worked example]',
        'Extension: [harder case, second representation, explain it to someone else]',
      ),
      h(2, 'Homework'),
      p('[Task and due date.]'),
    ),
  },
  {
    id: 'studynotes',
    name: 'Cornell Study Notes',
    description: 'Cue column, notes and a summary you write from memory',
    category: 'Education',
    keywords: ['cornell', 'revision', 'lecture', 'study', 'notes', 'school'],
    content: doc(
      h(1, '[Topic]'),
      p('[Course] · [Date] · [Source: lecture, chapter, video]', { styleId: 'subtitle' }),
      table(
        ['Cues and questions', 'Notes'],
        ['[Question this section answers]', '[The point, in your own words. Do not transcribe.]'],
        ['[Key term]', '[Definition, plus an example that is not the one you were given.]'],
        ['[Question]', '[Notes]'],
        ['[Question]', '[Notes]'],
      ),
      p(),
      h(2, 'Summary'),
      p(
        'Cover the notes column and write this from memory in three or four sentences. If you cannot, you have found the part to reread.',
      ),
      h(2, 'Still unclear'),
      ul('[The thing to ask about or look up.]'),
    ),
  },
  {
    id: 'bookreport',
    name: 'Book Report',
    description: 'Summary, characters, themes and your own verdict',
    category: 'Education',
    keywords: ['reading', 'review', 'literature', 'school', 'english'],
    content: doc(
      h(1, '[Book Title]'),
      p('by [Author] · Report by [Your Name] · [Date]', { styleId: 'subtitle' }),
      rich({}, t('Genre: ', 'bold'), t('[Genre]')),
      rich({}, t('Published: ', 'bold'), t('[Year]')),
      rich({}, t('Pages: ', 'bold'), t('[000]')),
      h(2, 'What happens'),
      p(
        'Summarise the plot in one paragraph without giving away the ending - unless your teacher asked you to.',
      ),
      h(2, 'Main characters'),
      ul(
        '[Name] - [who they are and what they want]',
        '[Name] - [who they are and what they want]',
      ),
      h(2, 'Setting'),
      p('[Where and when, and why it matters to the story.]'),
      h(2, 'Themes'),
      p('[What the book is actually about underneath the plot. Give one example from the text.]'),
      h(2, 'A passage worth quoting'),
      p('"[Quotation]" (p. 00)', { styleId: 'quote' }),
      p('[Why you chose it.]'),
      h(2, 'What I thought'),
      p(
        'Give your opinion and the reason for it. Say who you would recommend it to, and who you would not.',
      ),
    ),
  },
  {
    id: 'syllabus',
    name: 'Course Syllabus',
    description: 'Course outline with policies, schedule and grading',
    category: 'Education',
    keywords: ['course', 'outline', 'teaching', 'university', 'class'],
    content: doc(
      h(1, '[Course Number]: [Course Title]'),
      p('[Term Year] · [Days and times] · [Room]', { styleId: 'subtitle' }),
      rich({}, t('Instructor: ', 'bold'), t('[Name] · [email] · Office hours [times, place]')),
      h(2, 'Course description'),
      p('[Two or three sentences on what the course covers and who it is for.]'),
      h(2, 'Learning outcomes'),
      ol(
        '[What a student who passes can do that they could not before.]',
        '[Outcome]',
        '[Outcome]',
      ),
      h(2, 'Required materials'),
      ul('[Text, edition, and whether it must be bought]'),
      h(2, 'Schedule'),
      table(
        ['Week', 'Topic', 'Reading', 'Due'],
        ['1', '[Topic]', '[Reading]', '-'],
        ['2', '[Topic]', '[Reading]', '[Assignment]'],
        ['3', '[Topic]', '[Reading]', '-'],
        ['4', '[Topic]', '[Reading]', '[Assignment]'],
      ),
      p(),
      h(2, 'Grading'),
      table(
        ['Component', 'Weight'],
        ['[Assignments]', '[00%]'],
        ['[Midterm]', '[00%]'],
        ['[Final]', '[00%]'],
        ['[Participation]', '[00%]'],
      ),
      p(),
      h(2, 'Course policies'),
      p('[Late work, attendance, academic honesty, accommodations, and where to get help.]'),
    ),
  },

  // ------------------------------------------------------------------ Flyers

  {
    id: 'eventflyer',
    name: 'Event Flyer',
    description: 'A bold event poster with a clear date, venue and registration line',
    category: 'Flyers',
    keywords: ['poster', 'event', 'announcement', 'community', 'sale'],
    content: doc(
      p('', { shading: '#2f5496', spaceAfter: 18 }),
      h(1, '[EVENT NAME]', { textAlign: 'center', styleId: 'title' }),
      p('[The one line that makes someone stop and read]', {
        textAlign: 'center',
        styleId: 'subtitle',
      }),
      p('', { borderColor: '#2f5496', borderSides: 'bottom', spaceAfter: 18 }),
      rich({ textAlign: 'center' }, t('[Day, Date]', 'bold')),
      rich({ textAlign: 'center' }, t('[Start time – end time]', 'bold')),
      rich({ textAlign: 'center' }, t('[Venue name, street address]', 'bold')),
      p(),
      p(
        'Two or three sentences on what will actually happen, who it is for, and what it costs. Anything longer will not be read standing up.',
        { textAlign: 'center' },
      ),
      p(),
      p('[Free entry · Tickets [price] · Register at [link]]', {
        textAlign: 'center',
        styleId: 'subtitle',
      }),
      p(),
      hr(),
      p('Questions? [Name] · [email@address.com] · [(000) 000-0000]', {
        textAlign: 'center',
      }),
    ),
  },
  {
    id: 'forsaleflyer',
    name: 'For Sale Flyer',
    description: 'Item, price, condition and contact - a noticeboard sheet',
    category: 'Flyers',
    keywords: ['selling', 'classified', 'advert', 'noticeboard', 'poster'],
    content: doc(
      h(1, 'FOR SALE', { textAlign: 'center', styleId: 'title' }),
      p('[Item name]', { textAlign: 'center', styleId: 'subtitle' }),
      hr(),
      rich({ textAlign: 'center' }, t('[$000]', 'bold')),
      p('[Or nearest offer]', { textAlign: 'center', styleId: 'subtitle' }),
      p(),
      h(2, 'Details'),
      table(
        ['Item details', 'Information'],
        ['Condition', '[New / like new / used]'],
        ['Age', '[How old it is]'],
        ['Reason for selling', '[Short and honest]'],
        ['Collection', '[Pickup only / can deliver locally]'],
      ),
      p(),
      h(2, 'What is included'),
      ul('[Item and accessories]', '[Manual, box, spares]'),
      p(),
      p('Insert a photograph above this line - a flyer without one gets ignored.', {
        textAlign: 'center',
        styleId: 'subtitle',
      }),
      hr(),
      p('Contact [Name] · [(000) 000-0000] · [email@address.com]', { textAlign: 'center' }),
    ),
  },

  // ------------------------------------------------------------------- Cards

  {
    id: 'invitation',
    name: 'Party Invitation',
    description: 'Centred invitation with the who, what, where and RSVP',
    category: 'Cards',
    keywords: ['party', 'rsvp', 'birthday', 'celebration', 'invite'],
    content: doc(
      p(),
      p('You are invited to', { textAlign: 'center', styleId: 'subtitle' }),
      h(1, '[The Occasion]', { textAlign: 'center', styleId: 'title' }),
      p('in honour of [name]', { textAlign: 'center', styleId: 'subtitle' }),
      p('', { borderColor: '#2f5496', borderSides: 'bottom', spaceAfter: 18 }),
      rich({ textAlign: 'center' }, t('[Day, Date]', 'bold')),
      p('[Time]', { textAlign: 'center' }),
      p('[Venue]', { textAlign: 'center' }),
      p('[Street address]', { textAlign: 'center' }),
      p(),
      p('[Dress code, or what to bring, or "just yourself"]', {
        textAlign: 'center',
        styleId: 'subtitle',
      }),
      p(),
      p('', { borderColor: '#2f5496', borderSides: 'top', spaceBefore: 12 }),
      rich({ textAlign: 'center' }, t('RSVP by [date] ', 'bold'), t('to [name] on [phone or email]')),
    ),
  },
  {
    id: 'greetingcard',
    name: 'Greeting Card',
    description: 'A full-page greeting and a separate message page to personalise',
    category: 'Cards',
    keywords: ['card', 'birthday', 'thank you', 'congratulations', 'message'],
    content: doc(
      p('A little note for you', { textAlign: 'center', styleId: 'subtitle', spaceBefore: 54 }),
      h(1, '[Happy Birthday]', { textAlign: 'center', styleId: 'title' }),
      p('[Name]', { textAlign: 'center', styleId: 'subtitle' }),
      p('[A short wish, memory or reason to celebrate.]', { textAlign: 'center', spaceBefore: 30 }),
      { type: 'pageBreak' },
      h(2, 'Dear [Name],'),
      p('[Write the message here. Say the specific thing; that is the whole point of a card.]'),
      p('[Add a favourite memory or something you are looking forward to together.]'),
      p('[With love,]', { textAlign: 'right' }),
      p('[Your name]', { textAlign: 'right' }),
    ),
  },

  // ----------------------------------------------------------------- Holiday

  {
    id: 'holidayparty',
    name: 'Holiday Party Invitation',
    description: 'Seasonal invitation with RSVP and what-to-bring lines',
    category: 'Holiday',
    keywords: ['christmas', 'seasonal', 'party', 'december', 'invite', 'office'],
    content: doc(
      p('', { shading: '#c00000', spaceAfter: 18 }),
      p('Please join us for the', { textAlign: 'center', styleId: 'subtitle' }),
      h(1, '[Annual Holiday Party]', { textAlign: 'center', styleId: 'title' }),
      p('hosted by [name or team]', { textAlign: 'center', styleId: 'subtitle' }),
      p(),
      rich({ textAlign: 'center' }, t('[Friday, 00 December]', 'bold')),
      p('[Time] until [time]', { textAlign: 'center' }),
      p('[Venue, street address]', { textAlign: 'center' }),
      p(),
      h(2, 'On the night', { textAlign: 'center' }),
      ul('[Food and drink]', '[Music, games, or the gift exchange]', '[Anything else]'),
      p(),
      p('[Bring a wrapped gift under [amount] if you are joining the exchange.]', {
        textAlign: 'center',
        styleId: 'subtitle',
      }),
      p('', { borderColor: '#c00000', borderSides: 'top', spaceBefore: 12 }),
      rich({ textAlign: 'center' }, t('RSVP by [date] ', 'bold'), t('to [name] at [email]')),
    ),
  },
  {
    id: 'holidaynewsletter',
    name: 'Holiday Family Letter',
    description: "The year's news for the people on your card list",
    category: 'Holiday',
    keywords: ['christmas', 'family', 'annual', 'year in review', 'card'],
    content: doc(
      h(1, 'Season’s Greetings from the [Family Name]s', { textAlign: 'center' }),
      p('[Year]', { textAlign: 'center', styleId: 'subtitle' }),
      hr(),
      p('Dear friends and family,'),
      p(),
      p(
        'Open with the one thing that actually defined the year for you. Everyone writes "where did the year go" - write something only your family could write.',
      ),
      h(2, 'The news'),
      ul(
        '[Person] - [what they did this year, in one sentence]',
        '[Person] - [what they did this year, in one sentence]',
        '[Person] - [what they did this year, in one sentence]',
      ),
      h(2, 'Where we went'),
      p('[The trip, the move, the weekend that was worth the drive.]'),
      h(2, 'What we are looking forward to'),
      p('[One or two things in the year ahead.]'),
      p(),
      p(
        'Thank you for the letters, calls and visits. We hope the season is kind to you and we would love to see you in [next year].',
      ),
      p(),
      p('With love,'),
      p('[Your names]'),
      p('[Address] · [email@address.com]', { styleId: 'subtitle' }),
    ),
  },

  // ---------------------------------------------------------------- Personal

  {
    id: 'todolist',
    name: 'To-Do List',
    description: 'Checklist split into today, this week and waiting on',
    category: 'Personal',
    keywords: ['tasks', 'checklist', 'planner', 'productivity', 'todo'],
    content: doc(
      h(1, 'To-Do'),
      p('[Week of date]', { styleId: 'subtitle' }),
      h(2, 'Today'),
      checklist('[The one thing that has to happen today]', '[Task]', '[Task]'),
      h(2, 'This week'),
      checklist('[Task]', '[Task]', '[Task]'),
      h(2, 'Waiting on someone else'),
      checklist('[What, who, and since when]'),
      h(2, 'Someday'),
      checklist('[The thing you keep moving forward - decide to drop it or schedule it]'),
    ),
  },
  {
    id: 'weeklyplanner',
    name: 'Weekly Planner',
    description: 'Week-at-a-glance grid with priorities and notes',
    category: 'Personal',
    keywords: ['schedule', 'calendar', 'planner', 'week', 'timetable'],
    content: doc(
      h(1, 'Week of [date]'),
      h(2, 'Top three priorities'),
      ol('[Priority]', '[Priority]', '[Priority]'),
      h(2, 'The week'),
      table(
        ['Day', 'Morning', 'Afternoon', 'Evening'],
        ['Monday', '', '', ''],
        ['Tuesday', '', '', ''],
        ['Wednesday', '', '', ''],
        ['Thursday', '', '', ''],
        ['Friday', '', '', ''],
        ['Saturday', '', '', ''],
        ['Sunday', '', '', ''],
      ),
      p(),
      h(2, 'Notes'),
      p(),
    ),
  },
  {
    id: 'recipe',
    name: 'Recipe',
    description: 'A kitchen-ready recipe sheet with ingredients, timings and method',
    category: 'Personal',
    keywords: ['cooking', 'food', 'kitchen', 'card', 'baking'],
    content: doc(
      h(1, '[Recipe Name]'),
      p('[One line on where it came from or why it is worth making]', { styleId: 'subtitle' }),
      table(
        ['Serves', 'Prep', 'Cook', 'Total'],
        ['[0]', '[00 min]', '[00 min]', '[00 min]'],
      ),
      p(),
      h(2, 'Ingredients'),
      ul(
        '[Quantity] [ingredient]',
        '[Quantity] [ingredient]',
        '[Quantity] [ingredient]',
        '[Quantity] [ingredient]',
      ),
      h(2, 'Method'),
      ol(
        '[Step. Start with the verb and say what it should look like when it is done.]',
        '[Step]',
        '[Step]',
        '[Step]',
      ),
      h(2, 'Notes'),
      ul('[Substitutions]', '[How to store it, and for how long]', '[What you would do differently]'),
    ),
  },
  {
    id: 'budget',
    name: 'Monthly Budget',
    description: 'Income against planned and actual spending',
    category: 'Personal',
    keywords: ['money', 'finance', 'expenses', 'savings', 'tracker'],
    content: doc(
      h(1, 'Monthly Budget'),
      p('[Month Year]', { styleId: 'subtitle' }),
      h(2, 'Income'),
      table(
        ['Source', 'Planned', 'Actual'],
        ['[Salary, after tax]', '[0.00]', '[0.00]'],
        ['[Other income]', '[0.00]', '[0.00]'],
        ['Total income', '[0.00]', '[0.00]'],
      ),
      p(),
      h(2, 'Fixed costs'),
      table(
        ['Item', 'Planned', 'Actual'],
        ['[Rent or mortgage]', '[0.00]', '[0.00]'],
        ['[Utilities]', '[0.00]', '[0.00]'],
        ['[Insurance]', '[0.00]', '[0.00]'],
        ['[Subscriptions]', '[0.00]', '[0.00]'],
      ),
      p(),
      h(2, 'Variable costs'),
      table(
        ['Item', 'Planned', 'Actual'],
        ['[Groceries]', '[0.00]', '[0.00]'],
        ['[Transport]', '[0.00]', '[0.00]'],
        ['[Eating out]', '[0.00]', '[0.00]'],
        ['[Everything else]', '[0.00]', '[0.00]'],
      ),
      p(),
      h(2, 'Left over'),
      p('Income minus everything above. Decide where it goes before the month starts, or it goes nowhere.'),
    ),
  },
];

/** Template typography is stored on document nodes so it survives editing and export. */
function designTemplate(template: Template): Template {
  if (template.id === 'blank') return template;
  const academic = template.id === 'essay';
  const classic = academic || template.id === 'resume' || template.category === 'Letters';
  const celebratory = ['Cards', 'Holiday'].includes(template.category);
  const creative = template.category === 'Creative';
  const poster = template.category === 'Flyers';
  const compact = ['resume', 'resume-modern', 'agenda', 'minutes', 'syllabus', 'budget', 'lessonplan', 'proposal'].includes(template.id);
  const identities: Record<string, { accent: string; pale: string; titleFont?: string }> = {
    report: { accent: '#334e68', pale: '#edf2f7' },
    invoice: { accent: '#245b52', pale: '#edf5f2' },
    newsletter: { accent: '#7a4936', pale: '#f7f0ea', titleFont: 'Georgia' },
    'resume-modern': { accent: '#225d65', pale: '#edf5f5' },
    casestudy: { accent: '#34546b', pale: '#eef3f7' },
    editorialcalendar: { accent: '#62513c', pale: '#f6f2eb' },
    storyoutline: { accent: '#655272', pale: '#f3eff6' },
    greetingcard: { accent: '#526c55', pale: '#eff5ef' },
  };
  const identity = identities[template.id];
  const accent = identity?.accent ?? (academic || template.id === 'resume' ? '#20252b'
    : creative ? '#875136'
      : template.category === 'Education' ? '#496747'
        : template.category === 'Personal' ? '#236b63'
          : celebratory ? '#8c4358'
            : poster ? '#9a4627' : '#24536c');
  const pale = identity?.pale ?? (creative || poster ? '#f6f0e9' : celebratory ? '#fbf0f3'
    : ['Education', 'Personal'].includes(template.category) ? '#eff5ef' : '#edf5f7');
  const font = classic ? 'Times New Roman' : celebratory || creative ? 'Georgia' : 'Calibri';
  const size = academic ? 12 : compact ? 10 : 11;
  const titleSize = poster ? 36 : celebratory ? 30 : classic ? 22 : creative ? 28 : 26;

  function styleNode(node: Block, context: { size: number; color: string; font?: string; bold?: boolean; inCell?: boolean; align?: 'left' | 'right' } = { size, color: '#27313b' }): Block {
    if (node.type === 'text') {
      const current = node.marks?.find(mark => mark.type === 'textStyle')?.attrs ?? {};
      const marks = (node.marks ?? []).filter(mark => mark.type !== 'textStyle');
      if (context.bold && !marks.some(mark => mark.type === 'bold')) marks.push({ type: 'bold' });
      return { ...node, marks: [...marks, { type: 'textStyle', attrs: { fontFamily: context.font ?? font, fontSize: `${context.size}pt`, color: context.color, ...current } }] };
    }
    if (node.type === 'table') {
      const headers = node.content?.[0]?.content ?? [];
      const weights = headers.map(cell => {
        const label = cell.content?.flatMap(block => block.content?.map(run => run.text ?? '') ?? []).join(' ').toLowerCase() ?? '';
        return /description|notes|action|story|deliverable|topic|information|what|check|work item/.test(label) ? 1.8
          : /time|date|due|qty|rate|cost|amount|step|day|owner|status|weight/.test(label) ? 0.85 : 1.2;
      });
      const total = weights.reduce((sum, weight) => sum + weight, 0) || 1;
      const financial = template.id === 'invoice' || template.id === 'budget';
      return { ...node, attrs: { ...node.attrs, tableStyle: 'grid' }, content: node.content?.map((row, index) => ({
        ...row,
        content: row.content?.map((cell, column) => {
          const totalRow = financial && row.content?.[0]?.content?.some(block => block.content?.some(run => /^Total\b/.test(run.text ?? '')));
          return styleNode({
            ...cell, attrs: { ...cell.attrs, colwidth: [Math.round(624 * (weights[column] ?? 1) / total)], shading: index === 0 || totalRow ? pale : index % 2 === 0 ? '#f7f9fa' : '#ffffff' },
          }, { size: 9.5, color: index === 0 || totalRow ? accent : '#27313b', bold: index === 0 || totalRow, inCell: true, align: financial && column > 0 ? 'right' : 'left' });
        }),
      })) };
    }
    if (node.type === 'paragraph' || node.type === 'heading') {
      const heading = node.type === 'heading';
      const level = Number(node.attrs?.level ?? 1);
      const subtitle = node.attrs?.styleId === 'subtitle';
      const quote = ['quote', 'intenseQuote'].includes(String(node.attrs?.styleId));
      const attrs: Record<string, unknown> = {
        ...(context.inCell ? { textAlign: context.align ?? 'left' } : {}),
        spaceBefore: heading ? level === 1 ? 4 : compact ? 12 : 18 : 0,
        spaceAfter: academic ? 0 : context.inCell ? 2 : heading ? 7 : compact ? 5 : 9,
        lineHeight: heading ? '1.1' : academic ? '2' : '1.25',
        ...(heading && level === 2 ? { borderColor: accent, borderSides: 'bottom' } : {}),
        ...(quote ? { shading: pale, borderColor: accent, borderSides: 'left' } : {}),
        ...node.attrs,
      };
      if (attrs.borderColor) attrs.borderColor = accent;
      if (attrs.shading) attrs.shading = pale;
      const next = { ...context, font: heading ? identity?.titleFont ?? font : font,
        size: heading ? level === 1 ? titleSize : level === 2 ? classic ? 11 : 12 : 11 : subtitle ? 10 : context.size,
        color: heading ? accent : subtitle ? '#65717d' : context.color, bold: heading || context.bold };
      return { ...node, attrs, content: node.content?.map(child => styleNode(child, next)) };
    }
    return { ...node, content: node.content?.map(child => styleNode(child, context)) };
  }

  // Spacing belongs to the surrounding paragraphs, rather than blank rows that
  // consume a full line when users change fonts or paste another section.
  let blocks = template.content.content.filter((node, index, all) => node.type !== 'paragraph' || node.content?.length || node.attrs?.shading || node.attrs?.borderColor
    || (index === all.length - 1 && all[index - 1]?.type === 'heading'));
  if (!academic && !blocks.some(node => node.type === 'heading' && node.attrs?.level === 1)) {
    blocks = blocks.map((node, index) => index === 0 && node.type === 'paragraph'
      ? { ...node, type: 'heading', attrs: { ...node.attrs, level: 1 } } : node);
  }
  return { ...template, accent, content: doc(...blocks.map(node => styleNode(node))) };
}

export const TEMPLATES: Template[] = TEMPLATE_CONTENT.map(designTemplate);
