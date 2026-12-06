import { useState, useEffect } from "react";
import { HERO_CONTENT, EXPERIENCES, PROJECTS, REFLECTIONS } from "../constants";

// Automatically imports every image in this folder — no manual list needed
const projectImages = import.meta.glob("../assets/projects/*.jpg", {
	eager: true,
});

// Builds a lookup like { project: ..., project1: ..., project7: ... } from filenames
const IMAGE_MAP = Object.fromEntries(
	Object.entries(projectImages).map(([path, mod]) => {
		const key = path.split("/").pop().replace(".jpg", "").replace(/-/g, "");
		return [key, mod.default];
	}),
);

// Paste your Google Sheet ID into your .env file as VITE_GOOGLE_SHEET_ID
// e.g. https://docs.google.com/spreadsheets/d/THIS_PART_HERE/edit
const SHEET_ID = import.meta.env.VITE_GOOGLE_SHEET_ID || "";

function sheetUrl(tabName) {
	return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tabName)}`;
}

// Parses CSV, including quoted cells that contain commas, quotes or line breaks
// (needed for multi-paragraph text such as reflections)
function parseCsv(raw) {
	const rows = [];
	let row = [];
	let cell = "";
	let inQuotes = false;
	for (let i = 0; i < raw.length; i++) {
		const ch = raw[i];
		if (inQuotes) {
			if (ch === '"' && raw[i + 1] === '"') {
				cell += '"';
				i++;
			} else if (ch === '"') {
				inQuotes = false;
			} else {
				cell += ch;
			}
		} else if (ch === '"') {
			inQuotes = true;
		} else if (ch === ",") {
			row.push(cell.trim());
			cell = "";
		} else if (ch === "\n" || ch === "\r") {
			if (ch === "\r" && raw[i + 1] === "\n") i++;
			row.push(cell.trim());
			rows.push(row);
			row = [];
			cell = "";
		} else {
			cell += ch;
		}
	}
	if (cell || row.length) {
		row.push(cell.trim());
		rows.push(row);
	}
	const nonEmpty = rows.filter((r) => r.some((v) => v !== ""));
	if (nonEmpty.length < 2) return [];
	const [headers, ...body] = nonEmpty;
	return body.map((vals) =>
		Object.fromEntries(headers.map((h, i) => [h, vals[i] ?? ""])),
	);
}

export function usePortfolioData() {
	const [data, setData] = useState({
		heroBio: HERO_CONTENT,
		heroName: "Jaza Khan",
		heroTitle: "Software Developer",
		experiences: EXPERIENCES,
		projects: PROJECTS,
		reflections: REFLECTIONS,
	});
	const [loading, setLoading] = useState(!!SHEET_ID);
	const [error, setError] = useState(null);

	useEffect(() => {
		if (!SHEET_ID) return; // no sheet ID set — uses local constants as fallback

		async function fetchAll() {
			try {
				const [heroRaw, expRaw, projRaw, reflRaw] = await Promise.all([
					fetch(sheetUrl("Hero")).then((r) => r.text()),
					fetch(sheetUrl("Experience")).then((r) => r.text()),
					fetch(sheetUrl("Projects")).then((r) => r.text()),
					// A missing Reflections tab shouldn't break the rest of the site
					fetch(sheetUrl("Reflections"))
						.then((r) => (r.ok ? r.text() : ""))
						.catch(() => ""),
				]);

				// Hero tab: two columns — Key | Value
				const heroMap = Object.fromEntries(
					parseCsv(heroRaw).map((r) => [r.Key, r.Value]),
				);

				const experiences = parseCsv(expRaw).map((r) => ({
					year: r.year,
					role: r.role,
					company: r.company,
					description: r.description,
					technologies: r.technologies.split(",").map((t) => t.trim()),
					...(r.link ? { link: r.link } : {}),
				}));

				const projects = parseCsv(projRaw).map((r) => ({
					title: r.title,
					image: IMAGE_MAP[r.imageKey] ?? IMAGE_MAP.project,
					description: r.description,
					technologies: r.technologies.split(",").map((t) => t.trim()),
					link: r.link,
				}));

				// Reflections tab columns: title | category | date | content | accomplishments
				// accomplishments: one per line in the cell (Alt+Enter between them)
				// (rows without a title and content are skipped)
				const reflections = parseCsv(reflRaw)
					.filter((r) => r.title && r.content)
					.map((r) => ({
						title: r.title,
						category: r.category,
						date: r.date,
						content: r.content,
						accomplishments: (r.accomplishments ?? "")
							.split(/\r?\n/)
							.map((a) => a.replace(/^\s*[-•*]\s*/, "").trim())
							.filter(Boolean),
					}));

				setData({
					heroBio: heroMap.bio ?? HERO_CONTENT,
					heroName: heroMap.name ?? "Jaza Khan",
					heroTitle: heroMap.title ?? "Software Developer",
					experiences: experiences.length ? experiences : EXPERIENCES,
					projects: projects.length ? projects : PROJECTS,
					reflections: reflections.length ? reflections : REFLECTIONS,
				});
			} catch (err) {
				console.warn(
					"Could not load Google Sheet — using local data instead.",
					err,
				);
				setError(err);
			} finally {
				setLoading(false);
			}
		}

		fetchAll();
	}, []);

	return { data, loading, error };
}
