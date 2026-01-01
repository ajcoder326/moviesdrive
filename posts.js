// MoviesDrive Posts Module
// Fetches post listings from category pages and search

var BASE_URL = "https://moviesdrive.forum";

var headers = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
    "Referer": "https://google.com"
};

function getPosts(filter, page) {
    console.log("MoviesDrive getPosts:", filter, "page:", page);

    try {
        var url = BASE_URL + "/" + filter;
        if (page > 1) {
            url = url + "/page/" + page + "/";
        }

        var response = axios.get(url, { headers: headers });
        var $ = cheerio.load(response.data);
        var posts = [];

        // Parse post cards - common WordPress theme structure
        $("article, .post, .entry, .blog-entry").each(function () {
            var el = $(this);
            var linkEl = el.find("a").first();
            var imgEl = el.find("img").first();
            var titleEl = el.find("h2, h3, .entry-title, .post-title").first();

            var link = linkEl.attr("href") || "";
            var title = titleEl.text().trim() || linkEl.attr("title") || "";
            var thumbnail = imgEl.attr("src") || imgEl.attr("data-src") || "";

            if (link && link.indexOf(BASE_URL) !== -1 && title) {
                posts.push({
                    title: title,
                    link: link,
                    thumbnail: thumbnail
                });
            }
        });

        // Fallback: try simple link parsing if no articles found
        if (posts.length === 0) {
            $("a").each(function () {
                var el = $(this);
                var href = el.attr("href") || "";
                var title = el.text().trim();
                var img = el.find("img").first();

                // Filter for content links
                if (href.indexOf(BASE_URL) !== -1 &&
                    href.indexOf("/category/") === -1 &&
                    href.indexOf("/tag/") === -1 &&
                    href.indexOf("/page/") === -1 &&
                    title.length > 5) {
                    posts.push({
                        title: title,
                        link: href,
                        thumbnail: img.attr("src") || ""
                    });
                }
            });
        }

        // Remove duplicates
        var seen = {};
        var uniquePosts = [];
        for (var i = 0; i < posts.length; i++) {
            if (!seen[posts[i].link]) {
                seen[posts[i].link] = true;
                uniquePosts.push(posts[i]);
            }
        }

        console.log("Found", uniquePosts.length, "posts");
        return uniquePosts;

    } catch (err) {
        console.error("getPosts error:", err);
        return [];
    }
}

function getSearchPosts(query, page) {
    console.log("MoviesDrive search:", query, "page:", page);

    try {
        var url = BASE_URL + "/?s=" + encodeURIComponent(query);
        if (page > 1) {
            url = BASE_URL + "/page/" + page + "/?s=" + encodeURIComponent(query);
        }

        var response = axios.get(url, { headers: headers });
        var $ = cheerio.load(response.data);
        var posts = [];

        // Parse search results
        $("article, .post, .search-entry, .entry").each(function () {
            var el = $(this);
            var linkEl = el.find("a").first();
            var imgEl = el.find("img").first();
            var titleEl = el.find("h2, h3, .entry-title").first();

            var link = linkEl.attr("href") || "";
            var title = titleEl.text().trim() || linkEl.text().trim();
            var thumbnail = imgEl.attr("src") || imgEl.attr("data-src") || "";

            if (link && title) {
                posts.push({
                    title: title,
                    link: link,
                    thumbnail: thumbnail
                });
            }
        });

        console.log("Search found", posts.length, "results");
        return posts;

    } catch (err) {
        console.error("getSearchPosts error:", err);
        return [];
    }
}
