import Seo from "../components/Seo";
import ProjectGallery from "../components/ProjectGallery";
import projectData from "../public/data/projects.json";

export default function Projects() {
    return (
        <>
            <Seo
                title="Selected Work | Shryansh Parashar"
                description="Evidence-backed backend systems, applied AI, compiler, and Android engineering work by Shryansh Parashar."
                path="/projects"
            />
            <ProjectGallery projects={projectData.projects}/>
        </>
    );
}
