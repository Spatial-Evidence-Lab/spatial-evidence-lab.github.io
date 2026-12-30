/* ==========================================================
   SPATIAL EVIDENCE LAB — PROJECT CATALOGUE

   Projects page only. The catalogue classification is controlled
   by content/projects.json and content/taxonomy.json.

   Each project has:
     - one researchDomain
     - exactly three themes

   The same controlled values are used for:
     - filters
     - project-card labels
     - search
   ========================================================== */
(function () {
    "use strict";

    const root = document.querySelector("[data-project-catalogue]");
    if (!root) return;

    const projectsURL = root.dataset.projectsUrl || "/content/projects.json";
    const taxonomyURL = root.dataset.taxonomyUrl || "/content/taxonomy.json";
    const featuredGrid = root.querySelector("[data-featured-projects]");
    const grid = root.querySelector("[data-project-grid]");
    const count = root.querySelector("[data-project-count]");
    const emptyState = root.querySelector("[data-project-empty]");
    const filterToolbar = root.querySelector("[data-filter-toolbar]");
    const searchInput = root.querySelector("[data-project-search]");
    const activeFiltersEl = root.querySelector("[data-active-filters]");
    const mobileToggle = root.querySelector("[data-mobile-filter-toggle]");
    const mobileToggleCount = root.querySelector("[data-active-filter-count]");
    if (!grid) return;

    let projects = [];
    let taxonomy = {};
    let filterState = {};
    let openFilter = null;

    const FILTERS = [
        { key: "researchDomain", label: "Project category", source: "projectDomains", type: "objectName" },
        { key: "themes", label: "Theme", source: "projectThemes", type: "themeName" },
        { key: "location", label: "Location", type: "locationName" },
        { key: "geographicLevel", label: "Geographic level", type: "array" },
        { key: "status", label: "Status", source: "statusDefinitions", type: "array" }
    ];
    const availableProjectIds = new Set(["SEL-001", "SEL-002"]);
    const featuredIds = ["SEL-001", "SEL-002"];
    const featuredDetails = {
        "SEL-001": {
            stats: [["18,919", "Small Areas in scope"], ["40", "Weighted indicators"], ["7", "Domains"]],
            note: "18,914 areas have complete overall scores; one additional indicator is used for validation.",
            components: "Geographic analysis · Composite indicators · Spatial patterns · Cartography"
        },
        "SEL-002": {
            stats: [["8,196", "Residents in Bandon BUA"], ["34", "Small Areas"], ["4", "Screening areas"]],
            note: "22 of 34 Small Areas require more than 10 minutes' network walking access to a principal stop; eight fall within the lowest quarter of the accessibility index.",
            components: "Network analysis · Walking service areas · GTFS · Accessibility and vulnerability indices"
        }
    };

    const escapeHTML = value => String(value ?? "")
        .replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

    const valuesFor = (project, filter) => {
        const raw = project[filter.key];
        if (filter.type === "objectName") return raw?.name ? [raw.name] : [];
        if (filter.type === "themeName") return Array.isArray(raw) ? raw.map(v => v?.name || v).filter(Boolean) : [];
        if (filter.type === "locationName") return raw?.name ? [raw.name] : [];
        if (filter.type === "array") return Array.isArray(raw)
            ? raw.map(v => typeof v === "object" && v ? v.name : v).filter(Boolean)
            : (raw ? [raw] : []);
        return [];
    };

    const themeNames = project => valuesFor(project, {key:"themes", type:"themeName"});
    const domainName = project => valuesFor(project, {key:"researchDomain", type:"objectName"})[0] || "";
    const locationName = project => valuesFor(project, {key:"location", type:"locationName"})[0] || project.geography || "";

    const searchableText = project => [
        project.id, project.title, project.summary, project.geography,
        project.geographicType, project.analyticalScale, project.status,
        domainName(project), themeNames(project), project.tags, project.metadata
    ].flat(Infinity).filter(Boolean).join(" ").toLowerCase();

    const taxonomyValues = filter => {
        const source = filter.source && taxonomy[filter.source];
        return Array.isArray(source)
            ? source.map(item => typeof item === "object" && item ? item.name : item).filter(Boolean)
            : [];
    };

    const uniqueProjectValues = filter => {
        const values = new Set();
        projects.forEach(project => valuesFor(project, filter).forEach(value => values.add(value)));
        const preferred = taxonomyValues(filter);
        const ordered = preferred.filter(value => values.has(value));
        [...values].sort((a,b) => a.localeCompare(b)).forEach(value => {
            if (!ordered.includes(value)) ordered.push(value);
        });
        return ordered;
    };

    const projectMatches = project => {
        const query = (searchInput?.value || "").trim().toLowerCase();
        if (query && !searchableText(project).includes(query)) return false;
        return FILTERS.every(filter => {
            const selected = filterState[filter.key] || [];
            if (!selected.length) return true;
            const values = valuesFor(project, filter);
            return selected.some(value => values.includes(value));
        });
    };

    const filteredProjects = () => projects.filter(projectMatches);

    const createThemeLabels = project => themeNames(project)
        .map(theme => `<span class="project-card-theme">${escapeHTML(theme)}</span>`).join("");

    const createFeaturedDetails = project => {
        const details = featuredDetails[project.id];
        if (!details) return "";
        return `
            <div class="project-featured-stats" aria-label="Project statistics">
                ${details.stats.map(([value, label]) => `<div><strong>${escapeHTML(value)}</strong><span>${escapeHTML(label)}</span></div>`).join("")}
            </div>
            <p class="project-featured-note">${escapeHTML(details.note)}</p>
            <p class="project-featured-components"><strong>Research components</strong>${escapeHTML(details.components)}</p>`;
    };

    const createProjectCard = (project, featured = false) => {
        const article = document.createElement("article");
        const available = availableProjectIds.has(project.id) && Boolean(project.url);
        article.className = featured ? "project-card project-card--featured" : "project-card";
        if (!available) article.classList.add("project-card--unavailable");
        article.dataset.projectId = project.id || "";
        const image = project.image || "";
        const wrapper = available ? "a" : "div";
        const href = available ? ` href="${escapeHTML(project.url)}"` : "";
        article.innerHTML = `
            <${wrapper} class="project-card-link"${href}>
                ${image ? `<div class="project-card-image-wrap"><img class="project-card-image" src="${escapeHTML(image)}" alt="" loading="lazy"></div>` : ""}
                <div class="project-card-body">
                    <div class="project-card-meta-top">
                        <span class="project-card-id">${escapeHTML(project.id)}</span>
                    </div>
                    <p class="project-card-domain">${escapeHTML(domainName(project))}</p>
                    <h3>${escapeHTML(project.title || "Untitled project")}</h3>
                    <div class="project-card-themes" aria-label="Themes">${createThemeLabels(project)}<span class="project-card-status">${escapeHTML(project.status || "")}</span></div>
                    ${project.summary ? `<p class="project-card-description">${escapeHTML(project.summary)}</p>` : ""}
                    ${featured ? createFeaturedDetails(project) : ""}
                    <div class="project-card-bottom">
                        <span class="project-card-location">${escapeHTML(locationName(project))}</span>
                        <span class="project-card-link-label">${available ? 'View project <span aria-hidden="true">→</span>' : "Under construction"}</span>
                    </div>
                </div>
            </${wrapper}>`;
        return article;
    };

    const renderFeatured = () => {
        if (!featuredGrid) return;
        featuredGrid.innerHTML = "";
        featuredIds.map(id => projects.find(p => p.id === id)).filter(Boolean)
            .forEach(project => featuredGrid.appendChild(createProjectCard(project, true)));
    };

    const updateCount = visible => {
        if (count) count.textContent = `${visible.length} ${visible.length === 1 ? "project" : "projects"}`;
        if (emptyState) emptyState.hidden = visible.length !== 0;
    };

    const renderActiveFilters = () => {
        if (!activeFiltersEl) return;
        activeFiltersEl.innerHTML = "";
        const active = [];
        FILTERS.forEach(filter => (filterState[filter.key] || []).forEach(value => active.push({filter,value})));
        if (!active.length) {
            activeFiltersEl.hidden = true;
            if (mobileToggleCount) mobileToggleCount.textContent = "0";
            return;
        }
        activeFiltersEl.hidden = false;
        const label = document.createElement("span");
        label.className = "active-filters-label";
        label.textContent = "Selected";
        activeFiltersEl.appendChild(label);
        active.forEach(({filter,value}) => {
            const chip = document.createElement("span");
            chip.className = "filter-chip";
            chip.innerHTML = `${escapeHTML(value)} <button type="button" aria-label="Remove ${escapeHTML(value)} filter">×</button>`;
            chip.querySelector("button").addEventListener("click", () => {
                filterState[filter.key] = (filterState[filter.key] || []).filter(item => item !== value);
                syncFilterControls(); renderProjects();
            });
            activeFiltersEl.appendChild(chip);
        });
        const clear = document.createElement("button");
        clear.type = "button"; clear.className = "filter-clear-all"; clear.textContent = "Clear all";
        clear.addEventListener("click", clearFilters);
        activeFiltersEl.appendChild(clear);
        if (mobileToggleCount) mobileToggleCount.textContent = String(active.length);
    };

    const closeOpenFilter = () => {
        if (!openFilter) return;
        openFilter.querySelector(".filter-panel")?.setAttribute("hidden", "");
        openFilter.querySelector(".filter-trigger")?.setAttribute("aria-expanded", "false");
        openFilter = null;
    };

    const makeFilter = filter => {
        const wrap = document.createElement("div");
        wrap.className = "filter-popover"; wrap.dataset.filterKey = filter.key;
        const trigger = document.createElement("button");
        trigger.type = "button"; trigger.className = "filter-trigger"; trigger.setAttribute("aria-expanded","false");
        trigger.innerHTML = `<span class="filter-trigger-label">${escapeHTML(filter.label)}</span><span class="filter-trigger-summary">All</span><span class="filter-trigger-chevron" aria-hidden="true">⌄</span>`;
        const panel = document.createElement("div");
        panel.className = "filter-panel"; panel.hidden = true; panel.setAttribute("role","group"); panel.setAttribute("aria-label",filter.label);
        const heading = document.createElement("p"); heading.className="filter-panel-heading"; heading.textContent="Select one or more"; panel.appendChild(heading);
        uniqueProjectValues(filter).forEach(value => {
            const label=document.createElement("label"); label.className="filter-option";
            label.innerHTML=`<input type="checkbox" value="${escapeHTML(value)}"><span class="filter-option-label">${escapeHTML(value)}</span>`;
            const checkbox=label.querySelector("input");
            checkbox.addEventListener("change",()=>{
                const selected=new Set(filterState[filter.key]||[]);
                checkbox.checked ? selected.add(value) : selected.delete(value);
                filterState[filter.key]=[...selected]; updateFilterTrigger(wrap,filter); renderProjects();
            });
            panel.appendChild(label);
        });
        trigger.addEventListener("click",event=>{
            event.stopPropagation();
            if(openFilter && openFilter!==wrap) closeOpenFilter();
            const isOpen=!panel.hidden; panel.hidden=isOpen; trigger.setAttribute("aria-expanded",String(!isOpen)); openFilter=isOpen?null:wrap;
        });
        wrap.append(trigger,panel); return wrap;
    };

    const updateFilterTrigger = (wrap, filter) => {
        const selected=filterState[filter.key]||[];
        wrap.querySelector(".filter-trigger")?.classList.toggle("is-active",selected.length>0);
        const summary=wrap.querySelector(".filter-trigger-summary");
        if(summary) summary.textContent=selected.length===0?"All":selected.length===1?selected[0]:`${selected.length} selected`;
    };

    const initialiseFilters = () => {
        if(!filterToolbar) return;
        filterToolbar.innerHTML="";
        FILTERS.forEach(filter=>{filterState[filter.key]=[]; filterToolbar.appendChild(makeFilter(filter));});
        syncFilterControls();
    };

    const syncFilterControls = () => FILTERS.forEach(filter=>{
        const wrap=filterToolbar?.querySelector(`[data-filter-key="${CSS.escape(filter.key)}"]`); if(!wrap)return;
        const selected=new Set(filterState[filter.key]||[]);
        wrap.querySelectorAll("input[type=checkbox]").forEach(input=>input.checked=selected.has(input.value));
        updateFilterTrigger(wrap,filter);
    });

    const clearFilters = () => { FILTERS.forEach(filter=>filterState[filter.key]=[]); if(searchInput)searchInput.value=""; syncFilterControls(); renderProjects(); };
    const renderProjects = () => { const visible=filteredProjects(); grid.innerHTML=""; visible.forEach(p=>grid.appendChild(createProjectCard(p))); updateCount(visible); renderActiveFilters(); };

    searchInput?.addEventListener("input",renderProjects);
    mobileToggle?.addEventListener("click",()=>{const isOpen=filterToolbar.classList.toggle("is-open"); mobileToggle.setAttribute("aria-expanded",String(isOpen));});
    document.addEventListener("click",event=>{if(openFilter&&!openFilter.contains(event.target))closeOpenFilter();});
    document.addEventListener("keydown",event=>{if(event.key==="Escape")closeOpenFilter();});

    (async()=>{
        try{
            const [projectsResponse,taxonomyResponse]=await Promise.all([fetch(projectsURL,{cache:"no-store"}),fetch(taxonomyURL,{cache:"no-store"})]);
            if(!projectsResponse.ok||!taxonomyResponse.ok) throw new Error("Unable to load project catalogue data.");
            projects=await projectsResponse.json(); taxonomy=await taxonomyResponse.json();
            initialiseFilters();
            const requestedDomain = new URLSearchParams(window.location.search).get("domain");
            if (requestedDomain) {
                const match = projects.find(project => project.researchDomain?.key === requestedDomain);
                if (match) filterState.researchDomain = [match.researchDomain.name];
                syncFilterControls();
            }
            renderFeatured(); renderProjects();
        }catch(error){
            console.error("SEL project catalogue:",error); if(featuredGrid)featuredGrid.innerHTML=""; grid.innerHTML="";
            if(emptyState){emptyState.hidden=false;emptyState.textContent="Project catalogue could not be loaded.";}
        }
    })();

    window.SELProjects={getProjects:()=>projects,getFilteredProjects:filteredProjects,getTaxonomy:()=>taxonomy,getFilters:()=>JSON.parse(JSON.stringify(filterState)),render:renderProjects,clearFilters};
})();
