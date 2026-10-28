$ErrorActionPreference = "Stop"
$root = Join-Path $PSScriptRoot "contents"
$output = Join-Path $PSScriptRoot "contents-index.js"
$categoryDefinitions = @(
	@{ folder = "1_marketing"; id = "integrated-marketing"; title = "Integrated Marketing Strategy & Execution" },
	@{ folder = "2_brand strategy"; id = "brand-strategy"; title = "Brand Strategy & Asset Management" },
	@{ folder = "3_strategic_planning"; id = "business-strategy"; title = "Business & Distribution Strategy" }
)

function Get-Directories($folder) {
	@(Get-ChildItem -LiteralPath $folder -Directory |
		Sort-Object @{ Expression = {
			if ($_.Name -match "^\D*(\d+)") { [int]$matches[1] } else { 0 }
		} }, Name)
}

function Get-Files($folder) {
	if (-not (Test-Path -LiteralPath $folder -PathType Container)) { return @() }
	$basePath = (Resolve-Path -LiteralPath $folder).Path.TrimEnd("\")
	$files = @(Get-ChildItem -LiteralPath $folder -File -Recurse | ForEach-Object {
		$_.FullName.Substring($basePath.Length).TrimStart("\").Replace("\", "/")
	} | Where-Object { $_ -notmatch '(^|/)thumbnail\.[^/]+$' })
	@($files | Sort-Object @{ Expression = {
		$normalized = [regex]::Replace($_, "\d+", { param($match) $match.Value.PadLeft(8, "0") })
		$normalized
	} })
}

function Normalize-DisplayTitle($title) {
	$title = $title -replace '(?i)\bB2b\b', 'B2B'
	$title = $title -replace '(?i)\bCo[- ]Marketing\b', 'Co-Marketing'
	$title = $title -replace '(?i)\bTvshow\b', 'TV Show'
	$title = $title -replace '(?i)\bDramamovie\b', 'Drama&Movie'
	$title = $title -replace '(?i)\bCm\s?Song\b', 'CM Song'
	$title = $title -replace '(?i)\bMidlong Term\b', 'Mid-Long Term Business Strategy'
	return $title
}

function Get-FolderTitle($folder) {
	$name = $folder -replace "^(grid|project_materials?|content)\d*_?", ""
	$name = ($name -replace "[_-]+", " ").ToLowerInvariant()
	$title = [System.Globalization.CultureInfo]::CurrentCulture.TextInfo.ToTitleCase($name)
	$title = $title -replace '(?i)\bUsp\b', 'USP' -replace '(?i)\bAi\b', 'AI'
	return Normalize-DisplayTitle $title
}

function Get-MarkdownField($lines, $field) {
	$pattern = '^\*\*' + [regex]::Escape($field) + ':\*\*\s*(.*?)\s*$'
	foreach ($line in $lines) {
		if ($line -match $pattern) { return $matches[1].Trim() }
	}
	return ""
}

function Get-MarkdownSection($lines, $heading) {
	$sectionLines = [System.Collections.Generic.List[string]]::new()
	$inSection = $false
	foreach ($line in $lines) {
		if ($line -match '^###\s*(.+?)\s*$') {
			if ($inSection) { break }
			$inSection = $matches[1] -eq $heading
			continue
		}
		if ($inSection -and $line.Trim()) {
			$text = $line.Trim() -replace '^[-*]\s+', '' -replace '\*\*', '' -replace '^\d+\.\s*', ''
			$sectionLines.Add($text)
		}
	}
	return @($sectionLines.ToArray())
}

$categories = @(
	foreach ($category in $categoryDefinitions) {
		$categoryPath = Join-Path $root $category.folder
		$grids = @(
			foreach ($gridDirectory in (Get-Directories $categoryPath)) {
				if ($gridDirectory.Name -notmatch "^grid\d*_?") { continue }
				$gridPath = $gridDirectory.FullName
				$materialGroups = @(
					foreach ($materialDirectory in (Get-Directories $gridPath)) {
						if ($materialDirectory.Name -notmatch "^project_materials?\d*_?") { continue }
						$materialContents = @(
							foreach ($contentDirectory in (Get-Directories $materialDirectory.FullName)) {
								if ($contentDirectory.Name -match "^content\d*_?") {
									$preview = Get-ChildItem -LiteralPath $contentDirectory.FullName -File |
										Where-Object { $_.Name -match '^thumbnail\.(avif|gif|jpe?g|png|webp)$' } |
										Select-Object -First 1 -ExpandProperty Name
									if (-not $preview) { $preview = "" }
									@{
										folder = $contentDirectory.Name
										title = Get-FolderTitle $contentDirectory.Name
										files = @(Get-Files $contentDirectory.FullName)
										preview = $preview
									}
								}
							}
						)
						foreach ($file in (Get-ChildItem -LiteralPath $materialDirectory.FullName -File)) {
							$materialContents += @{
								folder = ""
								title = $file.Name
								files = @($file.Name)
							}
						}
						@{
							folder = $materialDirectory.Name
							title = Get-FolderTitle $materialDirectory.Name
							contents = $materialContents
						}
					}
				)

				$thumbnail = Get-ChildItem -LiteralPath $gridPath -File |
					Where-Object { $_.Name -match "^thumbnail\..+$" } |
					Select-Object -First 1 -ExpandProperty Name
				$projectTitle = Get-FolderTitle $gridDirectory.Name
				$period = ""
				$summary = "프로젝트 설명이 준비되면 이곳에 표시됩니다."
				$execution = @()
				$outcomes = @()
				$markdownPath = Join-Path $gridPath "project.md"
				if (Test-Path -LiteralPath $markdownPath -PathType Leaf) {
					$markdownLines = [System.IO.File]::ReadAllLines($markdownPath, [System.Text.Encoding]::UTF8)
					$markdownTitle = Get-MarkdownField $markdownLines "프로젝트명"
					if ($markdownTitle) { $projectTitle = Normalize-DisplayTitle $markdownTitle }
					$period = Get-MarkdownField $markdownLines "진행 시기"
					$intro = Get-MarkdownSection $markdownLines "한 줄 소개"
					if ($intro.Count) { $summary = $intro -join " " }
					$execution = @(Get-MarkdownSection $markdownLines "주요 실행 내용")
					$outcomes = @(Get-MarkdownSection $markdownLines "성과 및 효과")
				}

				@{
					id = "$($category.id)--$($gridDirectory.Name)"
					folder = ("contents/{0}/{1}" -f $category.folder, $gridDirectory.Name)
					title = $projectTitle
					period = $period
					summary = $summary
					execution = $execution
					outcomes = $outcomes
					thumbnail = $thumbnail
					materialGroups = $materialGroups
				}
			}
		)
		@{
			folder = $category.folder
			id = $category.id
			title = $category.title
			grids = $grids
		}
	}
)

$json = ConvertTo-Json -InputObject $categories -Depth 30
Set-Content -LiteralPath $output -Value "window.portfolioContentIndex = $json;" -Encoding UTF8
$gridCount = 0
foreach ($category in $categories) { $gridCount += $category.grids.Count }
Write-Output "Updated contents-index.js from $gridCount grid folders."
