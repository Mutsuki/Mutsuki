const fs = require('fs');
const path = require('path');

const USER = 'Mutsuki';
const ORG = 'fastapi-practices';
const TOKEN = process.env.GITHUB_TOKEN; // 从环境变量获取 GitHub Token
const headers = {
    'User-Agent': 'Github-Data-Fetcher-Script',
    'Accept': 'application/vnd.github.v3+json',
};

if (TOKEN) {
    headers['Authorization'] = `token ${ TOKEN }`;
}

/**
 * 封装 Fetch 请求
 */
async function getJson(url) {
    console.log(`Fetching: ${ url }`);
    try {
        const response = await fetch(url, { headers });
        if (!response.ok) {
            console.error(`Error ${ response.status }: ${ response.statusText }`);
            return null;
        }
        return await response.json();
    } catch (error) {
        console.error(`Fetch failed for ${ url }:`, error.message);
        return null;
    }
}

/**
 * GitHub GraphQL：过去一年贡献日历（供 ContributionGraph 风格组件使用）
 */
async function getContributionDays(login) {
    const query = `
      query($login: String!) {
        user(login: $login) {
          contributionsCollection {
            contributionCalendar {
              totalContributions
              weeks {
                contributionDays {
                  date
                  contributionCount
                }
              }
            }
          }
        }
      }`;
  console.log(`Fetching contribution calendar for ${ login }`);
    try {
        const response = await fetch('https://api.github.com/graphql', {
            method: 'POST',
            headers: {
                ...headers,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query, variables: { login } }),
        });
        if (!response.ok) {
            console.error(`GraphQL error ${ response.status }: ${ response.statusText }`);
            return { cg: [], cgTotal: 0 };
        }
        const json = await response.json();
        if (json.errors?.length) {
            console.error('GraphQL errors:', json.errors.map(e => e.message).join('; '));
            return { cg: [], cgTotal: 0 };
        }
        const calendar = json.data?.user?.contributionsCollection?.contributionCalendar;
        if (!calendar) return { cg: [], cgTotal: 0 };
        const cg = (calendar.weeks || []).flatMap(w =>
            (w.contributionDays || []).map(d => ({
                date: d.date,
                count: d.contributionCount ?? 0,
            }))
        );
        return { cg, cgTotal: calendar.totalContributions ?? 0 };
    } catch (error) {
        console.error('Contribution calendar fetch failed:', error.message);
        return { cg: [], cgTotal: 0 };
    }
}

/**
 * 主逻辑
 */
async function main() {
    const data = {
        u: null,  // User info
        uR: [],   // User repos
        o: null,  // Org info
        oR: [],   // Org repos
        ev: [],   // Events
        cg: [],   // Contribution calendar [{ date, count }]
        cgTotal: 0,
        updated_at: new Date().toISOString()
    };

    console.log("Starting data synchronization...");

    // 并发请求所有接口
    const [u, uR, o, oR, ev, contrib] = await Promise.all([
        getJson(`https://api.github.com/users/${ USER }`),
        getJson(`https://api.github.com/users/${ USER }/repos?per_page=100&sort=updated`),
        getJson(`https://api.github.com/orgs/${ ORG }`),
        getJson(`https://api.github.com/orgs/${ ORG }/repos?per_page=100&sort=updated`),
        getJson(`https://api.github.com/users/${ USER }/events?per_page=30`),
        getContributionDays(USER),
    ]);

    data.u = u;
    data.uR = uR || [];
    data.o = o;
    data.oR = oR || [];
    data.ev = ev || [];
    Object.assign(data, contrib);

    // 写入仓库根目录的 data.json
    const filePath = path.join(__dirname, '../data.json');
    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
        console.log(`Success: Data saved to ${ filePath }`);
    } catch (err) {
        console.error('Failed to write file:', err);
        process.exit(1);
    }
}

main();