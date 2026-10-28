(() => {
	const projects = window.portfolioProjects;

	function escapeHtml(value) {
		return String(value).replace(/[&<>"']/g, (character) => ({
			"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
		})[character]);
	}

	function firstContent(project) {
		for (const group of project.materialGroups) {
			const content = group.contents.find((item) => item.files.length);
			if (content) return { group, content };
		}
		const standaloneContent = project.standaloneContents.find((item) => item.files.length);
		if (standaloneContent) return { group: null, content: standaloneContent };
		if (project.directFiles?.length) return { group: null, content: { title: project.title, folder: "", files: project.directFiles } };
		return null;
	}

	function previewPath(project, group, content, filename) {
		return [project.folder, group?.folder, content.folder, filename].filter(Boolean).join("/");
	}

	function thumbnailPreview(project) {
		if (!project.thumbnail) return "";
		const path = `${project.folder}/${project.thumbnail}`;
		if (/\.(avif|gif|jpe?g|png|webp)$/i.test(project.thumbnail)) {
			return `<img src="${escapeHtml(path)}" alt="${escapeHtml(project.title)} 대표 이미지" loading="lazy">`;
		}
		if (/\.(mp4|mov|ogg|webm)$/i.test(project.thumbnail)) {
			const type = project.thumbnail.toLowerCase().endsWith(".mov") ? "video/quicktime" : `video/${project.thumbnail.split(".").pop().toLowerCase()}`;
			return `<video muted playsinline preload="metadata" aria-hidden="true"><source src="${escapeHtml(path)}" type="${type}"></video>`;
		}
		if (/\.pdf$/i.test(project.thumbnail)) {
			return `<iframe src="${escapeHtml(path)}#toolbar=0&navpanes=0" title="${escapeHtml(project.title)} 대표 자료" loading="lazy" tabindex="-1"></iframe>`;
		}
		return "";
	}

	for (const category of window.portfolioCategories) {
		const container = document.querySelector(`.project-grid-list[data-category="${category.id}"]`);
		if (!category.grids.length) {
			container.innerHTML = `<p class="grid-coming-soon">${escapeHtml(category.description)}<br>프로젝트별 grid 폴더가 준비되면 이곳에 추가됩니다.</p>`;
			continue;
		}

		for (const id of category.grids) {
			const project = projects[id];
			const assetCount = project.materialGroups.reduce((total, group) =>
				total + group.contents.reduce((count, content) => count + content.files.length, 0), 0
			) + project.standaloneContents.reduce((count, content) => count + content.files.length, 0) + (project.directFiles || []).length;
			const card = document.createElement("article");
			card.className = "project-card";
			const first = firstContent(project);
			const preview = thumbnailPreview(project) || (first && /\.(avif|gif|jpe?g|png|webp)$/i.test(first.content.files[0])
				? `<img src="${escapeHtml(previewPath(project, first.group, first.content, first.content.files[0]))}" alt="${escapeHtml(project.title)} 대표 이미지" loading="lazy">`
				: first && /\.(mp4|mov|ogg|webm)$/i.test(first.content.files[0])
					? `<video muted playsinline preload="metadata" aria-hidden="true"><source src="${escapeHtml(previewPath(project, first.group, first.content, first.content.files[0]))}"></video>`
					: `<span class="project-placeholder"><strong>${assetCount ? "＋" : "…"}</strong><span>${assetCount ? `${assetCount} project materials` : "Materials coming soon"}</span></span>`);
			card.innerHTML = `<a class="project-card-link" href="project.html?id=${encodeURIComponent(id)}"><span class="image">${preview}</span><h4>${escapeHtml(project.title)}</h4><p class="project-summary">${escapeHtml(project.summary)}</p><span class="project-card-footer"><span class="asset-count">${assetCount ? `${assetCount}개 프로젝트 자료` : "자료 준비 중"}</span><span class="open-label">프로젝트 보기 ↗</span></span></a>`;
			const previewVideo = card.querySelector("video");
			if (previewVideo) {
				previewVideo.addEventListener("loadedmetadata", () => {
					if (previewVideo.duration > 0.2) previewVideo.currentTime = 0.2;
				}, { once: true });
			}
			const previewFrame = card.querySelector("iframe");
			if (previewFrame) previewFrame.addEventListener("load", () => {
				previewFrame.closest(".image").classList.add("is-loaded");
			}, { once: true });
			container.append(card);
		}
	}

	const sectionNav = document.querySelector("#portfolio-nav");
	const topLinks = sectionNav.querySelectorAll("[data-scroll-top]");
	const sectionLinks = [...sectionNav.querySelectorAll(".portfolio-nav-tabs a")];
	const sections = sectionLinks.map((link) => document.querySelector(link.hash)).filter(Boolean);

	function updateSectionNavigation() {
		const activeSection = sections.find((section) => {
			const bounds = section.getBoundingClientRect();
			return bounds.top <= 90 && bounds.bottom > 90;
		});
		const atTop = window.scrollY <= 12;

		for (const link of topLinks) {
			if (atTop) link.setAttribute("aria-current", "location");
			else link.removeAttribute("aria-current");
		}
		for (const link of sectionLinks) {
			if (activeSection && link.hash === `#${activeSection.id}`) {
				link.setAttribute("aria-current", "location");
			} else {
				link.removeAttribute("aria-current");
			}
		}
	}

	for (const link of topLinks) {
		link.addEventListener("click", (event) => {
			event.preventDefault();
			window.scrollTo({ top: 0, behavior: "smooth" });
		});
	}

	const contactForm = document.querySelector("#contact-form");
	contactForm.addEventListener("submit", (event) => {
		event.preventDefault();
		const formData = new FormData(contactForm);
		const name = formData.get("name").trim();
		const email = formData.get("email").trim();
		const message = formData.get("message").trim();
		const subject = `포트폴리오 문의 - ${name}`;
		const body = `보내는 사람: ${name}\n이메일: ${email}\n\n${message}`;
		window.location.href = `mailto:chosoar@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
	});

	window.addEventListener("scroll", updateSectionNavigation, { passive: true });
	window.addEventListener("hashchange", updateSectionNavigation);
	updateSectionNavigation();

	if (new URLSearchParams(window.location.search).get("scroll") === "top") {
		window.addEventListener("pageshow", () => {
			window.scrollTo(0, 0);
			window.history.replaceState(null, "", window.location.pathname);
			updateSectionNavigation();
		}, { once: true });
	}
})();
