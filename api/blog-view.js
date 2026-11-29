import { kv } from '@vercel/kv';
import { withApiSecurity } from '../lib/apiSecurity.js';
import {
  findCountablePostBySlug,
  getViewCount,
  incrementViewCount,
} from '../lib/blogViewsStore.js';
import { isValidBlogSlug } from '../lib/spamGuard.js';

const DATA_KEY = 'website_data';

async function loadWebsiteData() {
  try {
    const kvData = await kv.get(DATA_KEY);
    if (!kvData) return null;
    return typeof kvData === 'string' ? JSON.parse(kvData) : kvData;
  } catch (error) {
    throw error;
  }
}

async function handler(req, res) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  if (req.method === 'GET') {
    const slug = String(req.query?.slug || '').trim();
    if (!isValidBlogSlug(slug)) {
      return res.status(400).json({ success: false, error: 'Invalid slug' });
    }

    try {
      const data = await loadWebsiteData();
      const post = findCountablePostBySlug(data?.blog?.posts, slug);
      if (!post) {
        return res.status(404).json({ success: false, error: 'Post not found' });
      }

      const views = await getViewCount(slug, post.views);
      return res.status(200).json({ success: true, slug, views });
    } catch (error) {
      console.error('blog-view GET error:', error);
      return res.status(503).json({ success: false, error: 'Blog view service temporarily unavailable' });
    }
  }

  try {
    let body = req.body;
    if (!body || typeof body !== 'object') {
      try {
        if (typeof req.body === 'string' && req.body) {
          body = JSON.parse(req.body);
        }
      } catch {
        body = {};
      }
    }

    const postSlug = typeof body?.slug === 'string' ? body.slug.trim() : '';
    if (!isValidBlogSlug(postSlug)) {
      return res.status(400).json({ success: false, error: 'Invalid slug' });
    }

    const data = await loadWebsiteData();
    const post = findCountablePostBySlug(data?.blog?.posts, postSlug);
    if (!post) {
      return res.status(404).json({ success: false, error: 'Post not found' });
    }

    const eventId = body?.eventId;
    if (eventId !== undefined && (typeof eventId !== 'string' || !/^[A-Za-z0-9_-]{16,80}$/.test(eventId))) return res.status(400).json({success:false,error:'Invalid eventId'});
    const views = await incrementViewCount(postSlug, post.views, eventId);

    return res.status(200).json({
      success: true,
      slug: postSlug,
      views,
    });
  } catch (error) {
    console.error('blog-view POST error:', error);
    return res.status(503).json({ success: false, error: 'Blog view service temporarily unavailable' });
  }
}

export default withApiSecurity(handler, {
  scope: 'api_blog_view',
  methods: ['GET', 'POST'],
  maxBodyBytes: 4096,
});
