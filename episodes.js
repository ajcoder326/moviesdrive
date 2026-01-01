// MoviesDrive Episodes Module
// Extracts episode list from series pages

var headers = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
    "Referer": "https://google.com"
};

function getEpisodes(link) {
    console.log("MoviesDrive getEpisodes:", link);

    try {
        var response = axios.get(link, { headers: headers });
        var $ = cheerio.load(response.data);
        var episodes = [];

        // Look for mdrive.today archive links with episode info
        $(".entry-content a, .post-content a").each(function () {
            var el = $(this);
            var href = el.attr("href") || "";
            var text = el.text().trim();

            // Filter for mdrive archive links
            if (href.indexOf("mdrive.today") !== -1 || href.indexOf("mdrive.link") !== -1) {
                // Try to extract episode/quality info from text
                var episodeNum = "";
                var quality = "";

                // Extract quality
                if (text.indexOf("480p") !== -1) quality = "480p";
                else if (text.indexOf("720p") !== -1) quality = "720p";
                else if (text.indexOf("1080p") !== -1) quality = "1080p";
                else if (text.indexOf("2160p") !== -1 || text.indexOf("4K") !== -1) quality = "2160p";

                // Try to find episode indicator
                var epMatch = text.match(/(?:Episode|Ep|E)\s*(\d+)/i);
                if (epMatch) {
                    episodeNum = epMatch[1];
                }

                // Check for batch/complete season
                var isBatch = text.toLowerCase().indexOf("complete") !== -1 ||
                    text.toLowerCase().indexOf("batch") !== -1 ||
                    text.toLowerCase().indexOf("all episode") !== -1;

                episodes.push({
                    title: text || "Episode",
                    link: href,
                    episode: episodeNum,
                    quality: quality,
                    isBatch: isBatch
                });
            }
        });

        console.log("Found", episodes.length, "episode links");
        return episodes;

    } catch (err) {
        console.error("getEpisodes error:", err);
        return [];
    }
}
