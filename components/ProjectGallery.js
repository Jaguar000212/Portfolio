import {motion, useReducedMotion} from "framer-motion";
import Image from "next/image";
import {useEffect, useState} from "react";
import SectionHeading from "./SectionHeading";
import SegmentedSelector from "./SegmentedSelector";
import ArrowLinkIcon from "./ArrowLinkIcon";
import {cardHoverShadow, cardHoverTransition} from "../constants/animations";
import {useMouseMove} from "../hooks/useMouseMove";
import styles from "../styles/ProjectGallery.module.css";

const layout = [
    {id: "async-document-pipeline", note: "Worker tests cover both missing documents and forced failures.", detail: "An upload becomes a Redis queue job, Celery runs it, and the app streams progress to the review UI. PostgreSQL persists job state."},
    {id: "kompiler", note: "Tested with factorial and source-linked runtime errors.", detail: "The factorial test takes input 5 and returns 120; runtime-error tests check that diagnostics point back to the source line."},
    {id: "predictive-maintenance", note: "Adding model complexity barely changed modeled cost in this study.", detail: "Mean modeled cost per row: shallow tree 0.0826 ± 0.0137; XGBoost 0.0817 ± 0.0124 (cross-validation variation)."},
    {id: "track-at", note: "Local attendance data supports schema migrations and import/export."},
    {id: "gearbox", note: "A shared tool registry and reusable Compose UI keep the suite consistent."},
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

function GalleryCard({className, children, ...props}) {
    const {elementRef, isHovered, mouseHandlers} = useMouseMove();
    const reduceMotion = useReducedMotion();

    return (
        <motion.article
            {...props}
            ref={elementRef}
            className={`card relative bg-white dark:bg-gray-900 rounded-xl shadow-sm ${isHovered ? "gradient-border" : ""} ${className}`}
            whileHover={reduceMotion ? undefined : {y: -5, boxShadow: cardHoverShadow}}
            transition={cardHoverTransition}
            onHoverStart={mouseHandlers.onMouseEnter}
            onHoverEnd={mouseHandlers.onMouseLeave}
            onMouseMove={mouseHandlers.onMouseMove}
        >
            {children}
        </motion.article>
    );
}

function Feature({project, exhibit, lead = false}) {
    const {note} = exhibit;
    return (
        <GalleryCard className={`${styles.card} ${lead ? styles.lead : ""}`} aria-labelledby={`${project.id}-title`}>
            <div className={styles.cardBody}>
                <p className={styles.category}>{project.category}</p>
                <h3 id={`${project.id}-title`} className="font-heading">{project.title}</h3>
                <p className={styles.summary}>{project.summary}</p>
                <p className={styles.proof}>{note}</p>
            </div>
            <figure className={styles.cover}>
                <Image
                    src={`/images/project-covers/${project.id}.webp`}
                    alt=""
                    width={1440}
                    height={960}
                    loading={lead ? "eager" : "lazy"}
                    sizes="(max-width: 700px) 90vw, (max-width: 1280px) 48vw, 640px"
                />
            </figure>
            <details className={styles.details}>
                <summary>Case study<span className={styles.srOnly}>: {project.title}</span></summary>
                {project.problem ? (
                    <dl>
                        {evidenceFields.map(([label, field]) => (
                            <div key={field}><dt>{label}</dt><dd>{project[field]}</dd></div>
                        ))}
                        {exhibit.detail && <div><dt>Project detail</dt><dd>{exhibit.detail}</dd></div>}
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
        </GalleryCard>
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
};

const roleOptions = Object.entries(roles).map(([id, {label}]) => ({id, label}));

function roleFromLocation() {
    const role = new URLSearchParams(window.location.search).get("focus");
    return Object.prototype.hasOwnProperty.call(roles, role) ? role : "all";
}

function FeaturedCarousel({exhibits, byId}) {
    const [{active, direction}, setSlide] = useState({active: 0, direction: 0});
    const exhibit = exhibits[active];

    function move(direction) {
        setSlide(previous => ({
            active: (previous.active + direction + exhibits.length) % exhibits.length,
            direction,
        }));
    }
    if (!exhibit) return null;

    return (
        <section aria-labelledby="featured-projects-heading" aria-roledescription="carousel">
            <div className={styles.sectionBar}>
                <h2 id="featured-projects-heading" className="font-heading">Featured projects</h2>
                {exhibits.length > 1 && (
                    <div className={styles.carouselControls}>
                        <button type="button" aria-label="Previous project" aria-controls="featured-project" onClick={() => move(-1)}>←</button>
                        <span aria-live="polite" aria-atomic="true">
                            {active + 1} / {exhibits.length}<span className={styles.srOnly}>: {byId.get(exhibit.id).title}</span>
                        </span>
                        <button type="button" aria-label="Next project" aria-controls="featured-project" onClick={() => move(1)}>→</button>
                    </div>
                )}
            </div>
            <div id="featured-project">
                <div
                    key={exhibit.id}
                    className={styles.carouselSlide}
                    data-direction={direction ? (direction > 0 ? "forward" : "back") : undefined}
                >
                    <Feature project={byId.get(exhibit.id)} exhibit={exhibit} lead/>
                </div>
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

                <SegmentedSelector
                    options={roleOptions}
                    value={focus}
                    onChange={selectRole}
                    label="Browse by role"
                    controls="project-results"
                />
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
                                    <GalleryCard key={project.id} className={styles.moreCard}>
                                        <p className={styles.category}>{project.category}</p>
                                        <h3 className="font-heading">{project.title}</h3>
                                        <p className={styles.summary}>{project.summary}</p>
                                        <div className={styles.detailsLinks}><ProjectLinks project={project} showEvidence/></div>
                                    </GalleryCard>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </section>
    );
}
