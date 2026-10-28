(() => {
	const id = new URLSearchParams(window.location.search).get("id");
	const project = window.portfolioProjects[id];
	const category = window.portfolioCategories.find((item) => item.grids.includes(id));
	const imageTypes = new Set(["avif", "gif", "jpeg", "jpg", "png", "webp"]);
	const modal = document.querySelector("#content-modal");
	const modalMedia = document.querySelector("#modal-media");
	let activeContent = null;
	let activeIndex = 0;

	function escapeHtml(value) {
		return String(value).replace(/[&<>"']/g, (character) => ({
			"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
		})[character]);
	}

	function assetUrl(path) {
		return path.split("/").map(encodeURIComponent).join("/");
	}

	function extensionOf(filename) {
		return filename.split(".").pop().toLowerCase();
	}

	function isImage(filename) {
		return imageTypes.has(extensionOf(filename));
	}

	function isVideo(filename) {
		return ["mp4", "mov", "ogg", "webm"].includes(extensionOf(filename));
	}

	function getContentPath(group, content, filename) {
		const parts = [project.folder, group?.folder, content.folder, filename].filter(Boolean);
		return parts.join("/");
	}

	function setText(selector, value) {
		document.querySelector(selector).textContent = value;
	}

	function renderChannelLinks(channels) {
		if (!channels.length) return;
		const section = document.createElement("section");
		section.className = "material-group project-channels";
		const heading = document.createElement("h3");
		heading.textContent = "Brand Channels";
		const introduction = document.createElement("p");
		introduction.className = "project-channel-intro";
		introduction.textContent = "연간 마케팅 투자 전략에 맞춰 주요 브랜드 채널의 목표(KPI) 수립부터 성과 평가까지 전 과정을 총괄 디렉팅했습니다.";
		const list = document.createElement("ul");
		list.className = "project-channel-links";

		for (const channel of channels) {
			const item = document.createElement("li");
			const link = document.createElement("a");
			link.href = channel.href;
			link.target = "_blank";
			link.rel = "noopener noreferrer";
			const icon = document.createElement("img");
			icon.className = "project-channel-logo";
			icon.src = channel.icon;
			icon.alt = "";
			const label = document.createElement("span");
			label.textContent = channel.label;
			link.append(icon, label);
			item.append(link);
			list.append(item);
		}

		section.append(heading, introduction, list);
		document.querySelector("#project-material-groups").append(section);
	}

	function renderModalMedia() {
		const filename = activeContent.files[activeIndex];
		const url = assetUrl(getContentPath(activeContent.group, activeContent.content, filename));
		const extension = extensionOf(filename);
		modalMedia.querySelectorAll("video").forEach((video) => video.pause());
		modalMedia.replaceChildren();

		if (isImage(filename)) {
			const background = document.createElement("img");
			background.className = "modal-media-background";
			background.src = url;
			background.alt = "";
			const overlay = document.createElement("span");
			overlay.className = "modal-media-overlay";
			overlay.setAttribute("aria-hidden", "true");
			const image = document.createElement("img");
			image.className = "modal-media-image";
			image.src = url;
			image.alt = `${activeContent.content.title} - ${filename}`;
			modalMedia.append(background, overlay, image);
		} else if (isVideo(filename)) {
			const video = document.createElement("video");
			video.controls = true;
			video.playsInline = true;
			video.preload = "metadata";
			video.setAttribute("aria-label", `${activeContent.content.title} - ${filename}`);
			const source = document.createElement("source");
			source.src = url;
			source.type = extension === "mov" ? "video/quicktime" : `video/${extension}`;
			video.append(source);
			modalMedia.append(video);
		} else if (extension === "pdf") {
			const frame = document.createElement("iframe");
			frame.src = url;
			frame.title = filename;
			modalMedia.append(frame);
		} else {
			const link = document.createElement("a");
			link.href = url;
			link.target = "_blank";
			link.rel = "noopener";
			link.textContent = `${filename} 원본 파일 열기`;
			modalMedia.append(link);
		}

		setText("#modal-filename", filename);
		setText("#modal-count", `${activeIndex + 1} / ${activeContent.files.length}`);
		document.querySelector(".modal-previous").disabled = activeIndex === 0;
		document.querySelector(".modal-next").disabled = activeIndex === activeContent.files.length - 1;
	}

	function openContent(group, content) {
		activeContent = { group, content, files: content.files };
		activeIndex = 0;
		setText("#modal-title", content.title);
		renderModalMedia();
		modal.showModal();
		document.querySelector(".modal-close").focus();
	}

	function createContentCard(group, content) {
		const button = document.createElement("button");
		button.type = "button";
		button.className = "material-card";
		if (!content.files.length) {
			button.disabled = true;
			button.setAttribute("aria-label", `${content.title} 폴더에 준비된 파일이 없습니다`);
			const placeholder = document.createElement("span");
			placeholder.className = "material-preview-placeholder";
			placeholder.textContent = "…";
			const title = document.createElement("span");
			title.textContent = content.title;
			const note = document.createElement("small");
			note.textContent = "폴더는 생성되었으며 자료는 준비 중입니다";
			title.append(note);
			button.append(placeholder, title);
			return button;
		}

		button.setAttribute("aria-label", `${content.title} 콘텐츠 보기 (${content.files.length}개 파일)`);
		const firstFile = content.files[0];
		const previewFile = content.preview || firstFile;
		const previewPath = assetUrl(getContentPath(group, content, previewFile));
		let preview;

		if (isImage(previewFile)) {
			preview = document.createElement("img");
			preview.src = previewPath;
			preview.alt = "";
			preview.loading = "lazy";
		} else if (isVideo(previewFile)) {
			preview = document.createElement("video");
			preview.muted = true;
			preview.playsInline = true;
			preview.preload = "metadata";
			preview.setAttribute("aria-hidden", "true");
			const source = document.createElement("source");
			source.src = previewPath;
			source.type = extensionOf(firstFile) === "mov" ? "video/quicktime" : `video/${extensionOf(firstFile)}`;
			preview.append(source);
			preview.addEventListener("loadedmetadata", () => {
				if (preview.duration > 0.2) preview.currentTime = 0.2;
			}, { once: true });
		} else if (extensionOf(previewFile) === "pdf") {
			preview = document.createElement("iframe");
			preview.src = `${previewPath}#toolbar=0&navpanes=0`;
			preview.title = `${content.title} 미리보기`;
			preview.loading = "lazy";
		} else {
			preview = document.createElement("span");
			preview.className = "material-preview-placeholder";
			preview.textContent = "↗";
		}

		const title = document.createElement("span");
		title.textContent = content.title;
		const count = document.createElement("small");
		count.textContent = `${content.files.length}개 자료 · 눌러서 보기`;
		title.append(count);
		button.append(preview, title);
		button.addEventListener("click", () => openContent(group, content));
		return button;
	}

	function renderMaterialGrid(contents, group) {
		const grid = document.createElement("div");
		grid.className = "material-content-grid";
		for (const content of contents) grid.append(createContentCard(group, content));
		return grid;
	}

	function renderStandaloneFiles(contents, group) {
		const grid = document.createElement("div");
		grid.className = "standalone-media-grid";
		for (const content of contents) {
			for (const filename of content.files) {
				const url = assetUrl(getContentPath(group, content, filename));
				const figure = document.createElement("figure");
				figure.className = "standalone-asset";
				if (isImage(filename)) {
					const link = document.createElement("a");
					link.href = url;
					link.target = "_blank";
					link.rel = "noopener";
					const image = document.createElement("img");
					image.src = url;
					image.alt = `${content.title} - ${filename}`;
					image.loading = "lazy";
					link.append(image);
					figure.append(link);
				} else if (isVideo(filename)) {
					const video = document.createElement("video");
					video.controls = true;
					video.playsInline = true;
					video.preload = "none";
					const source = document.createElement("source");
					source.src = url;
					source.type = extensionOf(filename) === "mov" ? "video/quicktime" : `video/${extensionOf(filename)}`;
					video.append(source);
					figure.append(video);
				} else if (extensionOf(filename) === "pdf") {
					const link = document.createElement("a");
					link.href = url;
					link.target = "_blank";
					link.rel = "noopener";
					link.textContent = `${filename} 문서 열기 ↗`;
					figure.append(link);
				} else {
					const link = document.createElement("a");
					link.href = url;
					link.target = "_blank";
					link.rel = "noopener";
					link.textContent = `${filename} 원본 파일 열기 ↗`;
					figure.append(link);
				}

				const caption = document.createElement("figcaption");
				caption.textContent = content.files.length > 1 ? `${content.title} · ${filename}` : content.title;
				figure.append(caption);
				grid.append(figure);
			}
		}
		return grid;
	}

	if (!project || !category) {
		document.title = "프로젝트를 찾을 수 없습니다 | 조은정 포트폴리오";
		setText("#project-category", "PROJECT NOT FOUND");
		setText("#project-title", "프로젝트를 찾을 수 없습니다.");
		setText("#project-summary", "포트폴리오의 프로젝트 목록에서 확인하려는 작업을 선택해 주세요.");
		document.querySelector("#project-detail .project-overview").hidden = true;
		document.querySelector("#project-materials").hidden = true;
	} else {
		document.title = `${project.title} | 조은정 포트폴리오`;
		setText("#project-category", category.title);
		setText("#project-title", project.title);
		setText("#project-period", project.period || "");
		if (!project.period) document.querySelector("#project-period").hidden = true;
		setText("#project-summary", project.summary);

		const execution = document.querySelector("#project-execution");
		for (const item of project.execution || []) {
			const listItem = document.createElement("li");
			listItem.textContent = item;
			execution.append(listItem);
		}

		const outcomes = document.querySelector("#project-outcomes");
		for (const outcome of project.outcomes || []) {
			const listItem = document.createElement("li");
			listItem.textContent = outcome;
			outcomes.append(listItem);
		}
		if (project.outcomeNote) setText("#project-outcome-note", project.outcomeNote);
		else document.querySelector("#project-outcome-note").hidden = true;
		if (!(project.execution || []).length && !(project.outcomes || []).length) {
			document.querySelector("#project-detail .project-overview").hidden = true;
		}

		const materialContainer = document.querySelector("#project-material-groups");
		renderChannelLinks(project.channelLinks || []);
		for (const group of project.materialGroups) {
			const section = document.createElement("section");
			section.className = "material-group";
			const heading = document.createElement("h3");
			heading.textContent = group.title;
			section.append(heading);
			if (group.contents.length) {
				section.append(renderMaterialGrid(group.contents, group));
			} else {
				const emptyMessage = document.createElement("p");
				emptyMessage.textContent = "이 project_materials 폴더에는 아직 content 폴더가 없습니다.";
				section.append(emptyMessage);
			}
			materialContainer.append(section);
		}

		if (project.standaloneContents.length) materialContainer.append(renderStandaloneFiles(project.standaloneContents, null));

		const directFiles = project.directFiles || [];
		if (directFiles.length) {
			const directContents = directFiles.map((filename) => ({
				title: filename,
				folder: "",
				files: [filename]
			}));
			materialContainer.append(renderStandaloneFiles(directContents, null));
		}

		if (!project.materialGroups.length && !project.standaloneContents.length && !directFiles.length) {
			const emptyMessage = document.createElement("p");
			emptyMessage.textContent = "프로젝트 자료가 준비되면 이곳에 표시됩니다.";
			materialContainer.append(emptyMessage);
		}

		const categoryUrl = `portfolio.html#${category.id}`;
		document.querySelector("#back-link").href = categoryUrl;
		document.querySelector("#project-back-link").href = categoryUrl;
	}

	document.querySelector(".modal-close").addEventListener("click", () => modal.close());
	document.querySelector(".modal-previous").addEventListener("click", () => {
		if (activeIndex > 0) {
			activeIndex -= 1;
			renderModalMedia();
		}
	});
	document.querySelector(".modal-next").addEventListener("click", () => {
		if (activeContent && activeIndex < activeContent.files.length - 1) {
			activeIndex += 1;
			renderModalMedia();
		}
	});
	modal.addEventListener("click", (event) => {
		if (event.target === modal) modal.close();
	});
	modal.addEventListener("close", () => {
		modalMedia.querySelectorAll("video").forEach((video) => video.pause());
		modalMedia.replaceChildren();
		activeContent = null;
	});
	modal.addEventListener("keydown", (event) => {
		if (event.key === "ArrowLeft" && activeIndex > 0) {
			activeIndex -= 1;
			renderModalMedia();
		} else if (event.key === "ArrowRight" && activeContent && activeIndex < activeContent.files.length - 1) {
			activeIndex += 1;
			renderModalMedia();
		}
	});
})();
