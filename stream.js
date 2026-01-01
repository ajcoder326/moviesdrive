// MoviesDrive Stream Module
// Extracts streaming links from mdrive.today archive pages
// Follows chain: mdrive.today -> hubcloud/hubdrive/gdflix -> final stream

var headers = {
    "Cookie": "xla=s4t",
    "Referer": "https://google.com",
    "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"
};

function getStreams(link, type) {
    console.log("MoviesDrive getStreams:", link);

    try {
        // Handle mdrive.today archive pages
        if (link.indexOf("mdrive.today") !== -1 || link.indexOf("mdrive.link") !== -1) {
            return extractFromMdrive(link);
        }
        // Handle hubcloud/hubdrive directly
        else if (link.indexOf("hubcloud") !== -1) {
            return extractFromHubcloud(link);
        }
        else if (link.indexOf("hubdrive") !== -1) {
            return extractFromHubdrive(link);
        }
        else if (link.indexOf("gdflix") !== -1) {
            return extractFromGdflix(link);
        }
        else {
            // Try to fetch and find hub links
            return followLink(link);
        }
    } catch (err) {
        console.error("getStreams error:", err);
        return [];
    }
}

function extractFromMdrive(link) {
    console.log("Extracting from mdrive:", link);

    try {
        var response = axios.get(link, { headers: headers });
        var $ = cheerio.load(response.data);
        var streams = [];
        var seen = {};

        // Parse h5 tags for episode groups and links
        $("h5").each(function () {
            var el = $(this);
            var linkEl = el.find("a").first();

            if (linkEl.length > 0) {
                var href = linkEl.attr("href") || "";
                var text = linkEl.text().trim();

                if (href && !seen[href]) {
                    seen[href] = true;

                    // Determine server from URL/text
                    var server = "Download";
                    if (href.indexOf("hubcloud") !== -1 || text.indexOf("HubCloud") !== -1) {
                        server = "HubCloud";
                    } else if (href.indexOf("gdflix") !== -1 || text.indexOf("GDFlix") !== -1) {
                        server = "GDFlix";
                    } else if (href.indexOf("hubdrive") !== -1) {
                        server = "HubDrive";
                    } else if (text) {
                        server = text;
                    }

                    streams.push({
                        server: server,
                        link: href,
                        type: "direct",
                        headers: headers,
                        quality: ""
                    });
                }
            }
        });

        // Fallback: check all links
        if (streams.length === 0) {
            $("a").each(function () {
                var href = $(this).attr("href") || "";
                var text = $(this).text().trim();

                if ((href.indexOf("hubcloud") !== -1 ||
                    href.indexOf("hubdrive") !== -1 ||
                    href.indexOf("gdflix") !== -1) && !seen[href]) {
                    seen[href] = true;
                    streams.push({
                        server: text || "Download",
                        link: href,
                        type: "direct",
                        headers: headers,
                        quality: ""
                    });
                }
            });
        }

        console.log("Extracted", streams.length, "streams from mdrive");
        return streams;

    } catch (err) {
        console.error("extractFromMdrive error:", err);
        return [];
    }
}

function extractFromHubcloud(link) {
    console.log("Extracting from hubcloud:", link);

    try {
        var response = axios.get(link, { headers: headers });
        var html = response.data;

        // Check for META refresh
        var metaIdx = html.toLowerCase().indexOf('http-equiv="refresh"');
        if (metaIdx !== -1) {
            var urlIdx = html.indexOf("url=", metaIdx);
            if (urlIdx !== -1) {
                var urlStart = urlIdx + 4;
                var urlEnd = html.indexOf('"', urlStart);
                if (urlEnd === -1) urlEnd = html.indexOf("'", urlStart);
                if (urlEnd !== -1) {
                    var redirectUrl = html.substring(urlStart, urlEnd);
                    console.log("Following redirect:", redirectUrl);
                    response = axios.get(redirectUrl, { headers: headers });
                    html = response.data;
                }
            }
        }

        var $ = cheerio.load(html);
        var downloadLink = $("#download").attr("href");

        if (downloadLink) {
            console.log("Found download link:", downloadLink);
            var finalResponse = axios.get(downloadLink, { headers: headers });
            return extractLinksFromPage(finalResponse.data);
        }

        return extractLinksFromPage(html);

    } catch (err) {
        console.error("extractFromHubcloud error:", err);
        return [];
    }
}

function extractFromHubdrive(link) {
    console.log("Extracting from hubdrive:", link);

    try {
        var response = axios.get(link, { headers: headers });
        var $ = cheerio.load(response.data);

        var hubcloudLink = $('a[href*="hubcloud"]').first().attr("href");

        if (hubcloudLink) {
            console.log("Found hubcloud:", hubcloudLink);
            return extractFromHubcloud(hubcloudLink);
        }

        return extractLinksFromPage(response.data);

    } catch (err) {
        console.error("extractFromHubdrive error:", err);
        return [];
    }
}

function extractFromGdflix(link) {
    console.log("Extracting from gdflix:", link);

    try {
        var response = axios.get(link, { headers: headers });
        return extractLinksFromPage(response.data);
    } catch (err) {
        console.error("extractFromGdflix error:", err);
        return [];
    }
}

function followLink(url) {
    console.log("Following link:", url);

    try {
        var response = axios.get(url, { headers: headers });
        var $ = cheerio.load(response.data);

        // Look for hub links
        var hubLink = $('a[href*="hubdrive"]').first().attr("href");
        if (!hubLink) {
            hubLink = $('a[href*="hubcloud"]').first().attr("href");
        }
        if (!hubLink) {
            hubLink = $('a[href*="gdflix"]').first().attr("href");
        }

        if (hubLink) {
            if (hubLink.indexOf("hubcloud") !== -1) {
                return extractFromHubcloud(hubLink);
            } else if (hubLink.indexOf("hubdrive") !== -1) {
                return extractFromHubdrive(hubLink);
            } else {
                return extractFromGdflix(hubLink);
            }
        }

        return extractLinksFromPage(response.data);

    } catch (err) {
        console.error("followLink error:", err);
        return [];
    }
}

function extractLinksFromPage(html) {
    var $ = cheerio.load(html);
    var streams = [];
    var seen = {};

    var serverPatterns = ["pixel", "fsl", "hubcdn", "gdflix", "cloudrip"];
    var allLinks = $("a");

    console.log("Total links on page:", allLinks.length);

    for (var idx = 0; idx < allLinks.length; idx++) {
        var el = allLinks.eq(idx);
        var href = el.attr("href") || "";
        var text = el.text().trim();

        if (!href || href.indexOf("http") !== 0 || seen[href]) continue;
        if (href.indexOf("t.me") !== -1 || href.indexOf("telegram") !== -1) continue;

        var isValid = false;
        var server = "";

        for (var i = 0; i < serverPatterns.length; i++) {
            if (href.toLowerCase().indexOf(serverPatterns[i]) !== -1) {
                isValid = true;
                server = serverPatterns[i].toUpperCase();
                break;
            }
        }

        var classes = el.attr("class") || "";
        if (classes.indexOf("btn-success") !== -1 || classes.indexOf("btn-primary") !== -1) {
            isValid = true;
        }

        // Check for specific Android/App buttons
        if (text.toLowerCase().indexOf("app") !== -1 || el.attr("id") === "android_launch") {
            isValid = true;
            server = "In-App Download";
        }

        // Extract [ServerName] from text
        var bracketIdx = text.indexOf("[");
        if (bracketIdx !== -1) {
            var endIdx = text.indexOf("]", bracketIdx);
            if (endIdx !== -1) {
                server = text.substring(bracketIdx + 1, endIdx);
                isValid = true;
            }
        }

        if (isValid) {
            seen[href] = true;
            streams.push({
                server: server || "Download",
                link: href,
                type: "direct",
                headers: headers,
                quality: ""
            });
        }
    }

    console.log("Extracted", streams.length, "streams");
    return streams;
}
