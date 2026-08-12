import { FormEvent, RefObject, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Check,
  ChevronDown,
  FileText,
  Layers3,
  Mountain,
  SearchCheck,
  ShieldCheck,
} from 'lucide-react';

type FieldKey = 'siteName' | 'development' | 'terrain' | 'ground' | 'concern';
type FormValues = Record<FieldKey, string>;
type FormErrors = Partial<Record<FieldKey, string>>;

type Option = { value: string; label: string };

type SummaryData = FormValues & { generatedAt: string; focus: string };

const fields: { key: FieldKey; label: string; placeholder: string; icon: typeof FileText; options?: Option[]; helper?: string }[] = [
  { key: 'siteName', label: 'Project / Site Name', placeholder: 'Enter the project or site name', icon: FileText },
  {
    key: 'development', label: 'Development Type', placeholder: 'Select development type', icon: Building2,
    options: ['Building', 'Road', 'Bridge', 'Slope', 'Retaining Structure', 'Drainage or Infrastructure', 'Utilities', 'Other'].map((label) => ({ value: label, label })),
  },
  {
    key: 'terrain', label: 'General Terrain', placeholder: 'Select general terrain', icon: Mountain,
    options: ['Flat', 'Gently Sloping', 'Undulating', 'Hilly', 'Steep Slope', 'Low-Lying', 'Unknown / To Be Verified'].map((label) => ({ value: label, label })),
  },
  {
    key: 'ground', label: 'Expected Ground Condition', placeholder: 'Select expected ground condition', icon: Layers3,
    helper: 'Select only from available preliminary information. Actual subsurface conditions must be verified through appropriate ground investigation.',
    options: ['Engineered Fill', 'Uncontrolled or Existing Fill', 'Soft Clay', 'Alluvial Soil', 'Peat or Organic Soil', 'Residual Soil', 'Limestone or Karst', 'Rock', 'Mixed or Variable Ground', 'Unknown / To Be Verified'].map((label) => ({ value: label, label })),
  },
  {
    key: 'concern', label: 'Primary Geotechnical Concern', placeholder: 'Select primary concern', icon: SearchCheck,
    options: ['Settlement', 'Bearing Capacity', 'Slope Stability', 'Retaining Structure Performance', 'Groundwater or Drainage', 'Erosion', 'Ground Movement', 'Limestone or Karst Features', 'Insufficient Ground Investigation Information', 'General Review / Not Yet Identified'].map((label) => ({ value: label, label })),
  },
];

const initialValues: FormValues = { siteName: '', development: '', terrain: '', ground: '', concern: '' };

const focusByConcern: Record<string, string> = {
  Settlement: 'Review the available information relating to soil compressibility, fill thickness, groundwater conditions, anticipated loading and potential total or differential ground movement.',
  'Bearing Capacity': 'Review the available information relating to subsurface stratification, material strength, groundwater conditions, foundation loading and the adequacy of ground investigation coverage.',
  'Slope Stability': 'Review the available information relating to slope geometry, geological structure, soil and rock conditions, groundwater, drainage, erosion and evidence of previous ground movement.',
  'Retaining Structure Performance': 'Review the available information relating to retained height, ground profile, surcharge loading, groundwater, drainage, foundation conditions and surrounding constraints.',
  'Groundwater or Drainage': 'Review the available information relating to groundwater levels, seepage, surface runoff, drainage paths, seasonal variation and potential effects on the proposed works.',
  Erosion: 'Review the available information relating to surface runoff, exposed soil, drainage discharge, slope gradients, vegetation and existing signs of erosion.',
  'Ground Movement': 'Review the available information relating to cracks, deformation, settlement, slope movement, nearby construction activities, groundwater and historical site performance.',
  'Limestone or Karst Features': 'Review the available information relating to limestone bedrock, cavities, pinnacles, solution features, variable rockhead, groundwater and the suitability of the ground investigation method.',
  'Insufficient Ground Investigation Information': 'Review the scope, location, depth, quality and relevance of the available ground investigation information against the proposed development and anticipated ground variability.',
  'General Review / Not Yet Identified': 'Review the site setting, proposed development, available geological information, ground investigation coverage, groundwater conditions and surrounding constraints before identifying specific geotechnical matters.',
};

const checklist = [
  'Proposed development layout and structural loading', 'Existing and proposed ground levels', 'Site topography and surrounding constraints',
  'Geological and historical site information', 'Ground investigation scope, locations and depths', 'Soil and rock descriptions and test results',
  'Groundwater observations and drainage conditions', 'Evidence of fill, erosion or previous ground movement', 'Applicable project requirements, standards and design criteria',
];

function AppHeader() {
  return <header className="topbar"><div className="brand"><span className="brand-mark"><Layers3 size={15} strokeWidth={1.5} /></span><span>GEO / SITE REVIEW</span></div><div className="topbar-meta"><span className="topbar-badge">DOCUMENTATION SUPPORT</span><span className="topbar-note">Professional review required</span></div></header>;
}

function GeologicalBackdrop() {
  return <div className="backdrop" aria-hidden="true"><div className="sky-glow" /><div className="sun-haze" /><svg className="terrain terrain-back" viewBox="0 0 1440 420" preserveAspectRatio="none"><path d="M0 277C105 244 159 251 241 222c104-37 168 28 265-13 101-43 137-115 245-82 112 34 146 65 247 48 99-17 144-73 239-42 83 27 131 73 203 58v229H0Z" /><path d="M0 328c105-26 194-17 277-54 87-39 136 9 241-20 90-25 164-82 272-43 117 42 147 33 234 13 98-23 147 15 226-9 82-24 125-37 190-22v207H0Z" /></svg><svg className="terrain terrain-front" viewBox="0 0 1440 420" preserveAspectRatio="none"><path d="M0 328c114-55 221-2 332-32 117-32 174-94 297-63 123 31 153 78 273 51 105-23 159-53 257-31 103 23 186-12 281-40v227H0Z" /><path d="M0 366c109-37 204-20 306-44 98-23 160 15 263-13 101-27 188-46 296-11 106 35 189 11 284-16 114-33 191-10 291-19v165H0Z" /></svg><div className="sphere"><div className="sphere-shine" /></div><div className="contours contours-one" /><div className="contours contours-two" /></div>;
}

function EditorialHero() {
  return <section className="hero"><div className="eyebrow"><span className="eyebrow-line" />PRELIMINARY GEOTECHNICAL DOCUMENTATION</div><h1>Geotechnical<br /><em>Site Review</em><br />Summary Generator</h1><p className="hero-copy">Record the preliminary site context, identify the primary review matter and produce a structured summary for professional verification.</p><div className="hero-status"><span>05 REQUIRED INPUTS</span><ArrowDownRight size={14} /></div></section>;
}

function FormField({ field, value, error, touched, onChange, inputRef }: { field: typeof fields[number]; value: string; error?: string; touched: boolean; onChange: (value: string) => void; inputRef?: RefObject<HTMLInputElement> }) {
  const id = `field-${field.key}`;
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;
  const describedBy = [field.helper ? helperId : '', error && touched ? errorId : ''].filter(Boolean).join(' ') || undefined;
  const Icon = field.icon;
  return <div className={`field ${error && touched ? 'field-invalid' : ''}`}>
    <label htmlFor={id}><span className="field-label-icon"><Icon size={14} /></span>{field.label}<span className="required" aria-hidden="true">*</span></label>
    <div className="control-wrap">
      {field.options ? <><select id={id} value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={!!error && touched} aria-describedby={describedBy}><option value="">{field.placeholder}</option>{field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><ChevronDown className="select-chevron" size={17} aria-hidden="true" /></> : <input ref={inputRef} id={id} value={value} maxLength={100} placeholder={field.placeholder} onChange={(event) => onChange(event.target.value)} aria-invalid={!!error && touched} aria-describedby={describedBy} />}
      {error && touched && <AlertTriangle className="error-icon" size={16} aria-hidden="true" />}
    </div>
    {field.helper && <p className="helper" id={helperId}>{field.helper}</p>}
    {error && touched && <p className="error-text" id={errorId}><AlertTriangle size={13} />{error}</p>}
  </div>;
}

function SiteReviewForm({ values, errors, submitted, onChange, onSubmit, onReset, siteRef }: { values: FormValues; errors: FormErrors; submitted: boolean; onChange: (key: FieldKey, value: string) => void; onSubmit: (event: FormEvent) => void; onReset: () => void; siteRef: RefObject<HTMLInputElement> }) {
  return <section className="form-card" aria-labelledby="form-title"><div className="card-kicker">01 / SITE RECORD</div><div className="form-heading-row"><div><h2 id="form-title">Enter preliminary<br />site information</h2><p>All five fields are required.</p></div><div className="form-index">01</div></div>{submitted && Object.keys(errors).length > 0 && <div className="form-alert" role="alert" aria-live="assertive"><AlertTriangle size={17} />Please complete all required fields before generating the summary.</div>}<form onSubmit={onSubmit} noValidate><div className="fields">{fields.map((field) => <div key={field.key} ref={field.key === 'siteName' ? undefined : undefined}><FormField field={field} value={values[field.key]} error={errors[field.key]} touched={submitted} inputRef={field.key === 'siteName' ? siteRef : undefined} onChange={(value) => onChange(field.key, value)} /></div>)}</div><div className="form-actions"><button className="button button-primary" type="submit">Generate Summary<span className="button-arrow"><ArrowUpRight size={17} /></span></button><button className="button button-secondary" type="button" onClick={onReset}>Reset Form</button></div></form></section>;
}

function ReviewProtocolCard() {
  const stages = [['01', 'Record', 'Enter the available preliminary site information.'], ['02', 'Generate', 'Create a neutral, structured review summary.'], ['03', 'Verify', 'Review all content using professional judgement and appropriate site data.']];
  return <aside className="protocol-card" aria-labelledby="protocol-title"><div className="protocol-strip" /><div className="protocol-top"><span className="geo-word">GEO</span><span className="protocol-number">01</span></div><h2 id="protocol-title">PRELIMINARY<br />SITE REVIEW</h2><div className="protocol-stages">{stages.map(([number, title, description]) => <div className="protocol-stage" key={number}><span>{number}</span><div><h3>{title}</h3><p>{description}</p></div></div>)}</div><div className="human-pill"><ShieldCheck size={14} />HUMAN REVIEW</div></aside>;
}

function ProfessionalNotice() {
  return <section className="notice-card"><div className="notice-icon"><AlertTriangle size={20} /></div><div><div className="card-kicker notice-kicker">SAFETY PROTOCOL</div><h2>Professional Review Required</h2><p>This application supports preliminary documentation only. It does not provide geotechnical diagnosis, engineering calculations, design recommendations, regulatory approval or final safety decisions.</p><div className="notice-foot">Ground conditions and generated content must be verified by a suitably qualified geotechnical professional.</div></div></section>;
}

function EmptySummaryState() { return <section className="empty-summary"><div className="card-kicker">02 / GENERATED RECORD</div><p>Complete the five required fields to generate a structured site review summary.</p><ArrowDownRight size={17} /></section>; }

function ReviewChecklist() { return <div className="summary-section"><div className="section-label">04 / INFORMATION REQUIRING VERIFICATION</div><div className="checklist">{checklist.map((item, index) => <div className="check-row" key={item}><span>{String(index + 1).padStart(2, '0')}</span><Check size={15} /> <p>{item}</p></div>)}</div></div>; }

function GeneratedSummary({ data, stale, summaryRef }: { data: SummaryData; stale: boolean; summaryRef: React.RefObject<HTMLElement> }) {
  return <section className="summary-card" ref={summaryRef} aria-labelledby="summary-title"><div className="summary-accent" />{stale && <div className="stale-notice" role="status"><AlertTriangle size={16} />Form information has changed. Generate the summary again to update the output.</div>}<div className="summary-header"><div><div className="card-kicker">02 / GENERATED RECORD</div><h2 id="summary-title" tabIndex={-1}>Geotechnical Site Review Summary</h2></div><div className="summary-meta"><span>{data.generatedAt}</span><span className="pending-pill">PENDING PROFESSIONAL REVIEW</span></div></div><div className="summary-section"><div className="section-label">A / PROJECT INFORMATION</div><div className="info-grid">{[['Project / Site Name', data.siteName], ['Development Type', data.development], ['General Terrain', data.terrain], ['Expected Ground Condition', data.ground], ['Primary Geotechnical Concern', data.concern]].map(([label, value]) => <div className="info-item" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></div><div className="summary-section"><div className="section-label">B / PRELIMINARY REVIEW CONTEXT</div><p className="summary-paragraph">This preliminary record has been prepared for <strong>{data.siteName}</strong>, involving a <strong>{data.development}</strong> development. The reported terrain is <strong>{data.terrain}</strong>, while the expected ground condition is <strong>{data.ground}</strong>. The primary matter identified for further technical review is <strong>{data.concern}</strong>.</p><p className="summary-muted">These entries are based on preliminary information and do not represent verified subsurface conditions or an engineering conclusion.</p></div><div className="summary-section focus-section"><div className="section-label">C / SUGGESTED REVIEW FOCUS</div><h3>Suggested Review Focus <span>— Subject to Professional Verification</span></h3><p>{data.focus}</p></div><ReviewChecklist /><div className="review-status"><div className="status-top"><span className="section-label">05 / HUMAN REVIEW STATUS</span><span className="status-dot" /></div><h3>Pending Professional Review</h3><p>The generated summary has not been technically verified. A qualified geotechnical professional must review the source information, confirm the reported conditions and determine whether further investigation or assessment is required.</p></div><div className="summary-section disclaimer"><div className="section-label">06 / PROFESSIONAL DISCLAIMER</div><p><strong>Professional Review Required:</strong> This application supports preliminary documentation only. It does not provide geotechnical diagnosis, engineering calculations, design recommendations, regulatory approval or final safety decisions. Ground conditions and all generated content must be reviewed and verified by a suitably qualified geotechnical professional using appropriate site information and ground investigation data.</p></div></section>;
}

function App() {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [stale, setStale] = useState(false);
  const siteRef = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLElement>(null);

  useEffect(() => { document.title = 'Geotechnical Site Review Summary Generator'; }, []);

  const validate = (current: FormValues): FormErrors => {
    const next: FormErrors = {};
    const siteName = current.siteName.trim();
    if (siteName.length < 3 || siteName.length > 100) next.siteName = 'Please enter a valid project or site name.';
    if (!current.development) next.development = 'Please select a development type.';
    if (!current.terrain) next.terrain = 'Please select the general terrain.';
    if (!current.ground) next.ground = 'Please select the expected ground condition.';
    if (!current.concern) next.concern = 'Please select the primary geotechnical concern.';
    return next;
  };

  const handleChange = (key: FieldKey, value: string) => {
    const next = { ...values, [key]: value };
    setValues(next);
    if (submitted) setErrors(validate(next));
    if (summary) setStale(true);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanValues = { ...values, siteName: values.siteName.trim() };
    const nextErrors = validate(cleanValues);
    setSubmitted(true);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setTimeout(() => { const first = document.getElementById(`field-${Object.keys(nextErrors)[0]}`); (first as HTMLElement | null)?.focus(); }, 0);
      return;
    }
    setValues(cleanValues);
    const data: SummaryData = { ...cleanValues, generatedAt: new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date()), focus: focusByConcern[cleanValues.concern] };
    setSummary(data);
    setStale(false);
    setTimeout(() => { summaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); document.getElementById('summary-title')?.focus(); }, 40);
  };

  const handleReset = () => {
    if (summary && !window.confirm('Reset the form and remove the generated summary?')) return;
    setValues(initialValues); setErrors({}); setSubmitted(false); setSummary(null); setStale(false);
    setTimeout(() => siteRef.current?.focus(), 0);
  };

  return <div className="app-shell"><GeologicalBackdrop /><div className="page"><AppHeader /><main><EditorialHero /><div className="main-grid"><div className="main-column"><SiteReviewForm values={values} errors={errors} submitted={submitted} onChange={handleChange} onSubmit={handleSubmit} onReset={handleReset} siteRef={siteRef} /><ProfessionalNotice /></div><ReviewProtocolCard /></div>{summary ? <GeneratedSummary data={summary} stale={stale} summaryRef={summaryRef} /> : <EmptySummaryState />}<div className="live-region" aria-live="polite">{summary ? 'Summary generated. Pending professional review.' : ''}</div></main><footer><span>GEO / SITE REVIEW</span><span>DOCUMENTATION SUPPORT · HUMAN REVIEW REQUIRED</span></footer></div></div>;
}

export default App;
