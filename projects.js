(() => {
	const categories = window.portfolioContentIndex;
	const descriptions = {
		"integrated-marketing": "통합 마케팅 프로젝트",
		"brand-strategy": "브랜드 전략 프로젝트",
		"business-strategy": "전략 기획 프로젝트"
	};

	window.portfolioCategories = categories.map((category) => ({
		id: category.id,
		title: category.title,
		description: descriptions[category.id],
		grids: category.grids.map((grid) => grid.id)
	}));

	window.portfolioProjects = Object.fromEntries(categories.flatMap((category) =>
		category.grids.map((grid) => [grid.id, {
			title: grid.title,
			folder: grid.folder,
			period: grid.period,
			summary: grid.summary,
			execution: grid.execution,
			outcomes: grid.outcomes,
			thumbnail: grid.thumbnail,
			materialGroups: grid.materialGroups,
			channelLinks: grid.id === "integrated-marketing--grid0_investment_approval" ? [
				{ label: "Website", href: "https://www.greendongwha.com/home", icon: "assets/channel-icons/website.svg" },
				{ label: "Instagram", href: "https://www.instagram.com/green_dongwha/", icon: "assets/channel-icons/instagram.svg" },
				{ label: "Naver Blog", href: "https://blog.naver.com/dongwhagreen", icon: "assets/channel-icons/naver-blog-logo.svg" },
				{ label: "YouTube", href: "https://www.youtube.com/@green_dongwha", icon: "assets/channel-icons/youtube.svg" }
			] : [],
			standaloneContents: [],
			directFiles: []
		}])
	));
})();
