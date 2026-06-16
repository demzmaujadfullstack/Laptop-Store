"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Calendar, User, Eye, ArrowLeft, Share2, Clock } from 'lucide-react';
import BackButton from '@/components/BackButton';

interface Article {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  image: string;
  author: string;
  views: number;
  publishedAt: string;
  category: { name: string; slug: string; id: string };
}

interface RelatedArticle {
  id: string;
  title: string;
  slug: string;
  image: string;
  publishedAt: string;
}

export default function BlogDetailPage() {
  const { slug } = useParams();
  const router = useRouter();
  const [article, setArticle] = useState<Article | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<RelatedArticle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchArticle();
  }, [slug]);

  const fetchArticle = async () => {
    try {
      const res = await fetch(`/api/blog/articles/${slug}`);
      if (!res.ok) throw new Error('Article not found');
      const data = await res.json();
      setArticle(data.article);
      setRelatedArticles(data.relatedArticles || []);
    } catch (error) {
      console.error('Error fetching article:', error);
      router.push('/blog');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    alert('Link artikel telah disalin!');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!article) return null;

  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      <div className="container mx-auto px-4 py-8">
        <BackButton className="mb-4" />

        <div className="max-w-4xl mx-auto">
          {/* Hero Image */}
          <div className="rounded-xl overflow-hidden mb-6">
            {article.image ? (
              <img
                src={article.image}
                alt={article.title}
                className="w-full h-64 md:h-96 object-cover"
              />
            ) : (
              <div className="w-full h-64 md:h-96 bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-6xl">
                📝
              </div>
            )}
          </div>

          {/* Category */}
          <div className="mb-4">
            <Link
              href={`/blog?category=${article.category.id}`}
              className="inline-block bg-blue-100 text-blue-600 px-3 py-1 rounded-full text-sm hover:bg-blue-200 transition"
            >
              {article.category.name}
            </Link>
          </div>

          {/* Title */}
          <h1 className="text-3xl md:text-4xl font-bold mb-4">{article.title}</h1>

          {/* Meta Info */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-6 pb-4 border-b">
            <span className="flex items-center gap-1">
              <User size={16} /> {article.author}
            </span>
            <span className="flex items-center gap-1">
              <Calendar size={16} /> {formatDate(article.publishedAt)}
            </span>
            <span className="flex items-center gap-1">
              <Eye size={16} /> {article.views} views
            </span>
            <button
              onClick={handleShare}
              className="flex items-center gap-1 text-blue-600 hover:text-blue-700 ml-auto"
            >
              <Share2 size={16} /> Bagikan
            </button>
          </div>

          {/* Content */}
          <div 
            className="prose prose-lg max-w-none mb-8"
            dangerouslySetInnerHTML={{ __html: article.content }}
          />

          {/* Related Articles */}
          {relatedArticles.length > 0 && (
            <div className="mt-12 pt-8 border-t">
              <h2 className="text-2xl font-bold mb-6">Artikel Terkait</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedArticles.map((related) => (
                  <Link
                    key={related.id}
                    href={`/blog/${related.slug}`}
                    className="group bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-lg transition"
                  >
                    <div className="h-32 overflow-hidden">
                      {related.image ? (
                        <img
                          src={related.image}
                          alt={related.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-2xl">
                          📝
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold line-clamp-2 group-hover:text-blue-600 transition">
                        {related.title}
                      </h3>
                      <p className="text-xs text-gray-500 mt-2">
                        {formatDate(related.publishedAt)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}