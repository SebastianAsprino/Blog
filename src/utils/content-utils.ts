import { type CollectionEntry, getCollection } from "astro:content";
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import { getCategoryUrl } from "@utils/url-utils.ts";
import { siteConfig } from "@/config";

type Post = CollectionEntry<"posts">;

/** The post's language, or the site's when the post doesn't set one. */
export function getPostLang(post: Post): string {
	return post.data.lang || siteConfig.lang;
}

/** Every published post in every language. */
export async function getPublishedPosts(): Promise<Post[]> {
	return getCollection("posts", ({ data }) => {
		return import.meta.env.PROD ? data.draft !== true : true;
	});
}

/**
 * Whether a post shows up in the lists (home, archive, categories, tags, RSS).
 * A translation is left out when a version in the site's language exists:
 * it still gets its own page, linked from that version and through hreflang.
 */
function isListed(post: Post, all: Post[]): boolean {
	if (getPostLang(post) === siteConfig.lang) return true;
	const key = post.data.translationKey;
	if (!key) return true;
	return !all.some(
		(other) =>
			other.data.translationKey === key &&
			getPostLang(other) === siteConfig.lang,
	);
}

/** The posts the lists show, one language version per post. */
async function getListedPosts(): Promise<Post[]> {
	const all = await getPublishedPosts();
	return all.filter((post) => isListed(post, all));
}

// Retrieve the listed posts and sort them by publication date
async function getRawSortedPosts() {
	const allBlogPosts = await getListedPosts();

	const sorted = allBlogPosts.sort((a, b) => {
		const dateA = new Date(a.data.published);
		const dateB = new Date(b.data.published);
		return dateA > dateB ? -1 : 1;
	});
	return sorted;
}

export async function getSortedPosts() {
	const sorted = await getRawSortedPosts();

	for (let i = 1; i < sorted.length; i++) {
		sorted[i].data.nextSlug = sorted[i - 1].id;
		sorted[i].data.nextTitle = sorted[i - 1].data.title;
	}
	for (let i = 0; i < sorted.length - 1; i++) {
		sorted[i].data.prevSlug = sorted[i + 1].id;
		sorted[i].data.prevTitle = sorted[i + 1].data.title;
	}

	return sorted;
}

/**
 * Every published post, translations included, for generating the post pages.
 * A translation that is not listed gets the previous and next posts of the
 * version that is, in its own language when that post has a translation.
 */
export async function getAllPostsForPages(): Promise<Post[]> {
	const listed = await getSortedPosts();
	const all = await getPublishedPosts();
	const unlisted = all.filter(
		(post) => !listed.some((other) => other.id === post.id),
	);

	const sameKey = (a: Post, b: Post) =>
		!!a.data.translationKey && a.data.translationKey === b.data.translationKey;
	// The neighbour as `lang` readers should see it: its translation, if any.
	const inLang = (slug: string, title: string, lang: string) => {
		const neighbour = all.find((post) => post.id === slug);
		const translation =
			neighbour &&
			all.find(
				(post) => sameKey(post, neighbour) && getPostLang(post) === lang,
			);
		return translation
			? { slug: translation.id, title: translation.data.title }
			: { slug, title };
	};

	for (const post of unlisted) {
		const sibling = listed.find((other) => sameKey(other, post));
		if (!sibling) continue;
		const lang = getPostLang(post);
		const prev = inLang(sibling.data.prevSlug, sibling.data.prevTitle, lang);
		const next = inLang(sibling.data.nextSlug, sibling.data.nextTitle, lang);
		post.data.prevSlug = prev.slug;
		post.data.prevTitle = prev.title;
		post.data.nextSlug = next.slug;
		post.data.nextTitle = next.title;
	}
	return [...listed, ...unlisted];
}

export type PostForList = {
	slug: string;
	data: CollectionEntry<"posts">["data"];
};
export async function getSortedPostsList(): Promise<PostForList[]> {
	const sortedFullPosts = await getRawSortedPosts();

	// delete post.body
	const sortedPostsList = sortedFullPosts.map((post) => ({
		slug: post.id,
		data: post.data,
	}));

	return sortedPostsList;
}
export type Tag = {
	name: string;
	count: number;
};

export async function getTagList(): Promise<Tag[]> {
	const allBlogPosts = await getListedPosts();

	const countMap: { [key: string]: number } = {};
	allBlogPosts.forEach((post: { data: { tags: string[] } }) => {
		post.data.tags.forEach((tag: string) => {
			if (!countMap[tag]) countMap[tag] = 0;
			countMap[tag]++;
		});
	});

	// sort tags
	const keys: string[] = Object.keys(countMap).sort((a, b) => {
		return a.toLowerCase().localeCompare(b.toLowerCase());
	});

	return keys.map((key) => ({ name: key, count: countMap[key] }));
}

export type Category = {
	name: string;
	count: number;
	url: string;
};

export async function getCategoryList(): Promise<Category[]> {
	const allBlogPosts = await getListedPosts();
	const count: { [key: string]: number } = {};
	allBlogPosts.forEach((post: { data: { category: string | null } }) => {
		if (!post.data.category) {
			const ucKey = i18n(I18nKey.uncategorized);
			count[ucKey] = count[ucKey] ? count[ucKey] + 1 : 1;
			return;
		}

		const categoryName =
			typeof post.data.category === "string"
				? post.data.category.trim()
				: String(post.data.category).trim();

		count[categoryName] = count[categoryName] ? count[categoryName] + 1 : 1;
	});

	const lst = Object.keys(count).sort((a, b) => {
		return a.toLowerCase().localeCompare(b.toLowerCase());
	});

	const ret: Category[] = [];
	for (const c of lst) {
		ret.push({
			name: c,
			count: count[c],
			url: getCategoryUrl(c),
		});
	}
	return ret;
}
