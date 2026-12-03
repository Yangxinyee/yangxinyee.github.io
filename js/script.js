document.addEventListener('DOMContentLoaded', () => {
    let scholarData = null;

    const currentLanguage = () => document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';

    const formatScholarDate = (value, language) => {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '';
        const formatted = new Intl.DateTimeFormat(language === 'zh' ? 'zh-CN' : 'en-US', {
            month: 'long',
            year: 'numeric'
        }).format(date);
        return language === 'zh' ? `更新于 ${formatted}` : `Updated ${formatted}`;
    };

    // Short venue labels for the publication badges; unmatched venues fall back to their first segment.
    const venueBadges = [
        [/Internet of Things Journal/i, 'IEEE IoT J'],
        [/Connected Health/i, 'CHASE'],
        [/Smart Health/i, 'Smart Health'],
        [/medRxiv/i, 'medRxiv'],
        [/Clinical Breast Cancer/i, 'Clin Breast Cancer'],
        [/Meta-Radiology/i, 'Meta-Radiology'],
        [/Brain[-\u2010]X/i, 'Brain-X'],
        [/Computational Intelligence and Design/i, 'ISCID'],
        [/arXiv/i, 'arXiv']
    ];

    // Optional teaser figures keyed by exact publication title, e.g. { 'Paper title': 'assets/papers/figure.png' }.
    const paperFigures = {};

    // Papers selected for oral presentation, matched by a distinctive title fragment.
    const oralPapers = [
        'Reliability Stress Tests and Decision-Time Routing',
        'Confidence-gated cloud-edge cascade triage'
    ];

    // On-site paper pages, matched by a distinctive title fragment; they replace Scholar detail links.
    const paperLinks = [
        ['Reliability Stress Tests and Decision-Time Routing', '/papers/cxr-vlm-reliability-routing/'],
        ['Confidence-gated cloud-edge cascade triage', '/papers/vrm-cloud-edge-triage/'],
        ['Unified Platform for Radiology Report Generation', '/papers/radiology-report-platform/'],
        ['Turing Test Pilot Study of Attendings and Residents', '/papers/radiology-report-turing-test/'],
        ['Understanding the brain with attention', '/papers/transformers-brain-sciences-survey/'],
        ['Optimization of CNN for Diagnosis on Lung Disease', '/papers/lung-disease-cnn/'],
        ['EHR2Trace', '/papers/ehr2trace/'],
        ['Post-Cryoablation Biopsy', '/papers/breast-cryoablation-radiomics-reports/'],
        ['Steering Out of the Loop', '/papers/steering-out-of-the-loop/'],
        ['SAFE-T: A Survey and Framework', '/papers/safe-t-trustworthy-healthcare-ai-agents/']
    ];

    // Recent papers not yet indexed by Google Scholar; skipped automatically once Scholar lists the same title.
    const manualPublications = [
        {
            title: 'SAFE-T: A Survey and Framework for Trustworthy Healthcare AI Agents in the Internet of Medical Things',
            authors: 'X Yang, Y Shen, Y Wen, J Zhang, Y Zhang, Y Wang, Z Zhu, H Guo, Y Ren, Z Jiao, X Wang, S Mao',
            venue: 'IEEE Internet of Things Journal',
            year: '2026',
            citations: 0,
            link: 'https://doi.org/10.1109/JIOT.2026.3756010'
        },
        {
            title: 'Steering Out of the Loop: Does Weight-Space Programming Add Reasoning Ability?',
            authors: 'X Yang, Y Wang, H Bai',
            venue: 'arXiv preprint arXiv:2611.38097',
            year: '2026',
            citations: 0,
            link: 'https://arxiv.org/abs/2611.38097'
        },
        {
            title: 'Exploratory Evaluation of Radiology Report Embeddings and Mammographic Radiomics for Post-Cryoablation Biopsy and Biopsy-Proven Ipsilateral Breast Tumor Recurrence',
            authors: 'S Dubey, N Collins, X Yang, I Akinseye, Z Jiao, S Collins, C Boutros, RC Ward',
            venue: 'Clinical Breast Cancer',
            year: '2026',
            citations: 0,
            link: 'https://doi.org/10.1016/j.clbc.2026.10.015'
        },
        {
            title: 'EHR2Trace: Auditable EHR Data Infrastructure for Patient World Models and Clinical Agents',
            authors: 'X Yang, Y Wang, CT Lin, H Bai',
            venue: 'arXiv preprint arXiv:2609.38193',
            year: '2026',
            citations: 0,
            link: 'https://arxiv.org/abs/2609.38193'
        }
    ];

    const linkFor = (publication) => {
        const title = String(publication.title || '').toLowerCase();
        const match = paperLinks.find(([fragment]) => title.includes(fragment.toLowerCase()));
        return match ? match[1] : publication.link;
    };

    const badgeFor = (publication) => {
        const venue = String(publication.venue || '');
        const match = venueBadges.find(([pattern]) => pattern.test(venue));
        const label = match ? match[1] : venue.split(' · ')[0].replace(/^\d{4}\s+/, '').slice(0, 24);
        const oral = oralPapers.some((fragment) => String(publication.title || '').toLowerCase().includes(fragment.toLowerCase()));
        return [label, publication.year, oral ? 'Oral' : ''].filter(Boolean).join(' ');
    };

    const element = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };

    // Render an author string, bolding the site owner's name.
    const renderAuthors = (authors) => {
        const paragraph = element('p', 'paper-authors');
        const ownName = 'X Yang';
        String(authors || '').split(ownName).forEach((part, index) => {
            if (index > 0) paragraph.append(element('strong', '', ownName));
            if (part) paragraph.append(document.createTextNode(part));
        });
        return paragraph;
    };

    const renderScholarData = () => {
        if (!scholarData) return;
        const language = currentLanguage();

        Object.entries(scholarData.metrics || {}).forEach(([key, value]) => {
            const metric = document.querySelector(`[data-scholar-metric="${key}"]`);
            if (metric && Number.isFinite(Number(value))) metric.textContent = Number(value).toLocaleString(language === 'zh' ? 'zh-CN' : 'en-US');
        });

        const updated = document.querySelector('[data-scholar-updated]');
        if (updated) {
            const formatted = formatScholarDate(scholarData.updatedAt, language);
            if (formatted) updated.textContent = formatted;
        }

        const list = document.querySelector('[data-scholar-publications]');
        if (!list || !Array.isArray(scholarData.publications) || scholarData.publications.length === 0) return;
        const fragment = document.createDocumentFragment();
        const normalize = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const listed = new Set(scholarData.publications.map((publication) => normalize(publication.title)));
        const publications = [
            ...manualPublications.filter((publication) => !listed.has(normalize(publication.title))),
            ...scholarData.publications
        ];

        publications.forEach((publication) => {
            const box = element('div', 'paper-box');
            const badge = element('span', 'badge', badgeFor(publication));
            const text = element('div', 'paper-box-text');

            const figure = paperFigures[publication.title];
            if (figure) {
                const image = element('div', 'paper-box-image');
                const img = element('img');
                img.src = figure;
                img.alt = '';
                img.loading = 'lazy';
                image.append(badge, img);
                box.append(image);
            } else {
                text.append(badge);
            }

            const title = element('p', 'paper-title');
            const link = element('a', '', publication.title || 'Untitled publication');
            link.href = linkFor(publication) || scholarData.profile;
            if (!link.getAttribute('href').startsWith('/')) {
                link.target = '_blank';
                link.rel = 'noreferrer';
            }
            title.append(link);

            const venue = element('p', 'paper-venue');
            venue.append(element('em', '', [publication.venue, publication.year].filter(Boolean).join(', ')));
            const citations = Number(publication.citations || 0);
            if (citations > 0) venue.append(document.createTextNode(language === 'zh' ? ` · 引用 ${citations}` : ` · cited by ${citations}`));

            text.append(title, renderAuthors(publication.authors), venue);
            box.append(text);
            fragment.append(box);
        });

        list.replaceChildren(fragment);
    };

    fetch('/data/scholar.json', { cache: 'no-cache' })
        .then((response) => {
            if (!response.ok) throw new Error(`Scholar data request failed: ${response.status}`);
            return response.json();
        })
        .then((data) => {
            scholarData = data;
            renderScholarData();
        })
        .catch(() => { /* Accurate static content remains available as a fallback. */ });

    document.addEventListener('languagechange', renderScholarData);

    document.querySelectorAll('[data-current-year]').forEach((element) => { element.textContent = String(new Date().getFullYear()); });
});
