import Image from "next/image";
import {useEffect, useState} from "react";
import SectionHeading from "./SectionHeading";
import ArrowLinkIcon from "./ArrowLinkIcon";
import styles from "../styles/ProjectGallery.module.css";

const steps = [
    ["upload", "Upload", "FastAPI"],
    ["queue", "Queue", "Redis"],
    ["worker", "Process", "Celery"],
    ["review", "Review", "Live updates"],
];

const marks = {
    upload: "M12 15V3m-4 4 4-4 4 4M4 15v5h16v-5",
    queue: "M5 5h14M5 12h14M5 19h14",
    worker: "m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18",
    review: "M4 5h16v14H4zm4 7 3 3 5-6",
    compass: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4 6-2 6-6 2 2-6Z",
    tuner: "M2 12h4l2-7 4 14 4-14 2 7h4",
    scan: "M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6M6 12h12",
};

function Mark({name}) {
    return (
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d={marks[name]}/>
        </svg>
    );
}

function Pipeline() {
    return (
        <figure className={styles.pipeline} aria-label="Document pipeline architecture">
            <figcaption className={styles.visualLabel}><span aria-hidden="true"/> Job lifecycle</figcaption>
            <ol className={styles.steps}>
                {steps.map(([icon, label, system]) => (
                    <li key={icon}><Mark name={icon}/><strong>{label}</strong><small>{system}</small></li>
                ))}
            </ol>
            <p className={styles.flowNote}>Job state in PostgreSQL <span>·</span> Progress streamed to the UI</p>
        </figure>
    );
}

function Compiler() {
    return (
        <figure className={styles.compiler}>
            <figcaption className={styles.visualLabel}><span aria-hidden="true"/> Compiler stages</figcaption>
            <ol className={styles.compilerStages}>
                <li>Source</li><li>Tokens</li><li>IR</li><li>Output</li>
            </ol>
            <div className={styles.compilerSample}>
                <div><small>FACTORIAL TEST</small><code>write('Result: ', result);</code></div>
                <div><small>INPUT 5</small><strong>Result: 120</strong></div>
            </div>
        </figure>
    );
}

const costRows = [
    {name: "Shallow tree", value: 0.0826, spread: 0.0137},
    {name: "XGBoost", value: 0.0817, spread: 0.0124},
];

function CostChart() {
    const asPercent = (n) => n / 0.1 * 100 + "%";
    return (
        <figure className={styles.costChart}>
            <figcaption className={styles.visualLabel}><span aria-hidden="true"/> Modeled cost per row</figcaption>
            <ul className={styles.costRows}>
                {costRows.map(({name, value, spread}) => (
                    <li key={name}>
                        <div><strong>{name}</strong><span>{value.toFixed(4)} ± {spread.toFixed(4)}</span></div>
                        <div className={styles.plot} aria-hidden="true">
                            <i style={{left: asPercent(value - spread), width: asPercent(2 * spread)}}/>
                            <b style={{left: asPercent(value)}}/>
                        </div>
                    </li>
                ))}
            </ul>
            <div className={styles.axis} aria-hidden="true"><span>0</span><span>0.05</span><span>0.10</span></div>
            <p className={styles.flowNote}>Mean ± reported variation across cross-validation.</p>
        </figure>
    );
}

function Attendance() {
    return (
        <figure className={styles.attendance}>
            <Image src="/images/project-previews/track-at.png" alt="Screens from the track-At Android app" width={1200} height={600} sizes="(max-width: 760px) 90vw, 500px" />
        </figure>
    );
}

function GearBox() {
    return (
        <figure className={styles.gearbox} aria-label="Examples from the GearBox tool collection">
            <ul>
                {[["compass", "Compass"], ["tuner", "Pitch Tuner"], ["scan", "QR Scanner"]].map(([icon, title]) => (
                    <li key={icon}><Mark name={icon}/><span>{title}</span></li>
                ))}
            </ul>
        </figure>
    );
}

const layout = [
    {id: "async-document-pipeline", Visual: Pipeline, note: "Worker tests cover both missing documents and forced failures."},
    {id: "kompiler", Visual: Compiler, note: "Tested with factorial and source-linked runtime errors."},
    {id: "predictive-maintenance", Visual: CostChart, note: "Adding model complexity barely changed modeled cost in this study."},
    {id: "track-at", Visual: Attendance, note: "Local attendance data supports schema migrations and import/export."},
    {id: "gearbox", Visual: GearBox, note: "A shared tool registry and reusable Compose UI keep the suite consistent."},
];

const evidenceFields = [
    ["Problem", "problem"], ["What I built", "ownership"], ["Design", "architecture"],
    ["Evidence", "validation"], ["Scope", "limitation"],
];

function ProjectLinks({project, showEvidence = false, showSource = true, showDemo = true}) {
    return (
        <>
            {showSource && <a href={project.github} aria-label={`Source: ${project.title}`}>Source <ArrowLinkIcon/></a>}
            {showEvidence && project.evidence && project.evidence !== project.github && <a href={project.evidence}>{project.evidenceLabel || "Technical evidence"} <ArrowLinkIcon/></a>}
            {showDemo && project.demo && <a href={project.demo}>Releases <ArrowLinkIcon/></a>}
        </>
    );
}

function Feature({project, exhibit, lead = false}) {
    const {Visual, note} = exhibit;
    return (
        <article className={`card bg-white dark:bg-gray-900 rounded-xl shadow-sm ${styles.card} ${lead ? styles.lead : ""}`} aria-labelledby={`${project.id}-title`}>
            <div className={styles.cardBody}>
                <p className={styles.category}>{project.category}</p>
                <h3 id={`${project.id}-title`} className="font-heading">{project.title}</h3>
                <p className={styles.summary}>{project.summary}</p>
                <p className={styles.proof}>{note}</p>
            </div>
            <Visual/>
            <details className={styles.details}>
                <summary>Case study<span className={styles.srOnly}>: {project.title}</span></summary>
                {project.problem ? (
                    <dl>
                        {evidenceFields.map(([label, field]) => (
                            <div key={field}><dt>{label}</dt><dd>{project[field]}</dd></div>
                        ))}
                    </dl>
                ) : (
                    <dl>
                        <div><dt>Design</dt><dd>A shared tool registry organizes the suite; Compose components are reused across tool screens.</dd></div>
                        <div><dt>Evidence</dt><dd>The repository documents its architecture and includes device testing guidance for the individual tools.</dd></div>
                    </dl>
                )}
                <div className={styles.detailsLinks}><ProjectLinks project={project} showEvidence showSource={false}/></div>
            </details>
            <div className={styles.source}><ProjectLinks project={project} showDemo={false}/></div>
        </article>
    );
}

const roles = {
    all: {label: "All work", ids: layout.map(({id}) => id), more: ["restaurant-manager", "trading-bot", "wizardi", "noted", "wildfire-detection", "lotm-api"]},
    backend: {label: "Backend", ids: ["async-document-pipeline", "kompiler"], more: ["trading-bot", "wizardi", "lotm-api"],
        description: "Background jobs, durable state, and independently testable processing."},
    android: {label: "Android", ids: ["track-at", "gearbox", "kompiler"], more: ["restaurant-manager", "noted"],
        description: "Kotlin and Compose projects with distinct product, storage, and device constraints."},
    ai: {label: "AI & data", ids: ["predictive-maintenance"], more: ["wildfire-detection"],
        description: "Model evaluation, uncertainty, and the cost of making a decision."},
    sde: {label: "Core SDE", ids: ["kompiler", "async-document-pipeline", "gearbox"], more: ["trading-bot", "wizardi"],
        description: "Language tooling, asynchronous systems, and reusable app architecture."},
};

function roleFromLocation() {
    const role = new URLSearchParams(window.location.search).get("focus");
    return Object.prototype.hasOwnProperty.call(roles, role) ? role : "all";
}

function FeaturedCarousel({exhibits, byId}) {
    const [active, setActive] = useState(0);
    const exhibit = exhibits[active];
    if (!exhibit) return null;

    return (
        <section aria-labelledby="featured-projects-heading" aria-roledescription="carousel">
            <div className={styles.sectionBar}>
                <h2 id="featured-projects-heading" className="font-heading">Featured projects</h2>
                {exhibits.length > 1 && (
                    <div className={styles.carouselControls}>
                        <button type="button" aria-label="Previous project" aria-controls="featured-project" onClick={() => setActive((active + exhibits.length - 1) % exhibits.length)}>←</button>
                        <span aria-live="polite" aria-atomic="true">
                            {active + 1} / {exhibits.length}<span className={styles.srOnly}>: {byId.get(exhibit.id).title}</span>
                        </span>
                        <button type="button" aria-label="Next project" aria-controls="featured-project" onClick={() => setActive((active + 1) % exhibits.length)}>→</button>
                    </div>
                )}
            </div>
            <div id="featured-project">
                <Feature key={exhibit.id} project={byId.get(exhibit.id)} exhibit={exhibit} lead/>
            </div>
        </section>
    );
}

export default function ProjectGallery({projects}) {
    const [focus, setFocus] = useState("all");

    useEffect(() => {
        function syncFocus() { setFocus(roleFromLocation()); }
        syncFocus();
        window.addEventListener("popstate", syncFocus);
        return () => window.removeEventListener("popstate", syncFocus);
    }, []);

    function selectRole(role) {
        if (role === focus) return;
        const url = new URL(window.location.href);
        if (role === "all") url.searchParams.delete("focus");
        else url.searchParams.set("focus", role);
        window.history.pushState(window.history.state, "", url.toString());
        setFocus(role);
    }

    const byId = new Map(projects.map(project => [project.id, project]));
    const active = roles[focus];
    const exhibits = active.ids.map(id => layout.find(exhibit => exhibit.id === id)).filter(exhibit => exhibit && byId.has(exhibit.id));
    const more = active.more.map(id => byId.get(id)).filter(Boolean);
    return (
        <section className={`section-padding ${styles.gallery}`} aria-label="Selected Work">
            <div className="container-custom">
                <SectionHeading
                    as="h1"
                    title="Selected Work"
                    subtitle="Systems, experiments, and apps. See what they do and how they work."
                />

                <div className={styles.rolePicker} role="group" aria-label="Browse by role">
                    {Object.entries(roles).map(([id, role]) => (
                        <button key={id} type="button" aria-pressed={id === focus} aria-controls="project-results" onClick={() => selectRole(id)}>{role.label}</button>
                    ))}
                </div>
                <p className={styles.roleDescription} aria-live="polite">
                    {active.description || "Browse all projects, or pick a role to see the most relevant work first."}
                </p>

                <div id="project-results">
                    <FeaturedCarousel key={focus} exhibits={exhibits.slice(0, 3)} byId={byId}/>
                    {exhibits.length > 3 && (
                        <section className={styles.more} aria-labelledby="android-projects-heading">
                            <h2 id="android-projects-heading" className="font-heading">Android projects</h2>
                            <div className={styles.grid}>
                                {exhibits.slice(3).map(exhibit => (
                                    <Feature key={exhibit.id} project={byId.get(exhibit.id)} exhibit={exhibit}/>
                                ))}
                            </div>
                        </section>
                    )}
                    {focus === "ai" && <p className={styles.experience}>See my <a href="/journey">experience</a> for applied document extraction work.</p>}

                    {more.length > 0 && (
                        <section className={styles.more} aria-labelledby="more-work-heading">
                            <h2 id="more-work-heading" className="font-heading">More work</h2>
                            <div className={styles.moreGrid}>
                                {more.map(project => (
                                    <article key={project.id} className={`card bg-white dark:bg-gray-900 rounded-xl shadow-sm ${styles.moreCard}`}>
                                        <p className={styles.category}>{project.category}</p>
                                        <h3 className="font-heading">{project.title}</h3>
                                        <p className={styles.summary}>{project.summary}</p>
                                        <div className={styles.detailsLinks}><ProjectLinks project={project} showEvidence/></div>
                                    </article>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </section>
    );
}
