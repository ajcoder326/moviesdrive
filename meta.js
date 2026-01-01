// MoviesDrive Meta Module
// Extracts movie/series metadata from detail pages

var BASE_URL = "https://moviesdrive.forum";

var headers = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
    "Referer": "https://google.com"
};

function getMetaData(link) {
    console.log("MoviesDrive getMetaData:", link);

    try {
        var response = axios.get(link, { headers: headers });
        var $ = cheerio.load(response.data);

        // Extract title from h1 or entry-title
        var title = $("h1.entry-title, h1, .post-title").first().text().trim();
        if (!title) {
            title = $("title").text().split(" - ")[0].trim();
        }
        console.log("Title:", title);

        // Extract poster/thumbnail
        var poster = "";
        $(".entry-content img, .post-content img, article img").each(function () {
            var src = $(this).attr("src") || $(this).attr("data-src") || "";
            if (src && src.indexOf("logo") === -1 && src.indexOf("icon") === -1) {
                poster = src;
                return false; // break
            }
        });

        // Determine content type
        var contentType = "movie";
        var lowerTitle = title.toLowerCase();
        if (lowerTitle.indexOf("season") !== -1 ||
            lowerTitle.indexOf("episode") !== -1 ||
            lowerTitle.indexOf("s0") !== -1 ||
            lowerTitle.indexOf("web series") !== -1) {
            contentType = "series";
        }
        console.log("Content type:", contentType);

        // Extract description
        var description = "";
        $(".entry-content p, .post-content p").each(function () {
            var text = $(this).text().trim();
            if (text.length > 50 && text.indexOf("Download") === -1) {
                description = text;
                return false;
            }
        });

        // Extract download link groups (mdrive.today links)
        var linkList = [];
        var currentGroup = { title: "Download", links: [] };

        $(".entry-content a, .post-content a").each(function () {
            var el = $(this);
            var href = el.attr("href") || "";
            var text = el.text().trim();

            // Look for mdrive.today archive links
            if (href.indexOf("mdrive.today") !== -1 ||
                href.indexOf("mdrive.link") !== -1) {

                // Extract quality from text
                var quality = "";
                if (text.indexOf("480p") !== -1) quality = "480p";
                else if (text.indexOf("720p") !== -1) quality = "720p";
                else if (text.indexOf("1080p") !== -1) quality = "1080p";
                else if (text.indexOf("2160p") !== -1 || text.indexOf("4K") !== -1) quality = "2160p";

                currentGroup.links.push({
                    title: text || quality || "Download",
                    link: href,
                    quality: quality
                });
            }
        });

        if (currentGroup.links.length > 0) {
            linkList.push(currentGroup);
        }

        console.log("LinkList total groups:", linkList.length);

        return {
            title: title,
            poster: poster,
            description: description,
            type: contentType,
            linkList: linkList
        };

    } catch (err) {
        console.error("getMetaData error:", err);
        return null;
    }
}
