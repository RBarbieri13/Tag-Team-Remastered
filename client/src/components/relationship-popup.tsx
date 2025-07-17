import { useState, useEffect } from "react";
import { X, ExternalLink, Tag, Star, Users, Calendar, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { KnowledgeItem } from "@shared/schema";

interface RelationshipPopupProps {
  item: KnowledgeItem | null;
  onClose: () => void;
  relatedItems: KnowledgeItem[];
}

export function RelationshipPopup({ item, onClose, relatedItems }: RelationshipPopupProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (item) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  }, [item]);

  if (!item || !isVisible) return null;

  // Filter related items by category and tags
  const getRelatedByCategory = () => {
    return relatedItems.filter(relatedItem => 
      relatedItem.id !== item.id && 
      relatedItem.category === item.category
    ).slice(0, 5);
  };

  const getRelatedByTags = () => {
    const itemTags = item.tags || [];
    return relatedItems.filter(relatedItem => 
      relatedItem.id !== item.id && 
      relatedItem.tags?.some(tag => itemTags.includes(tag))
    ).slice(0, 5);
  };

  const getRelatedByCompany = () => {
    if (!item.company) return [];
    return relatedItems.filter(relatedItem => 
      relatedItem.id !== item.id && 
      relatedItem.company === item.company
    ).slice(0, 3);
  };

  const relatedByCategory = getRelatedByCategory();
  const relatedByTags = getRelatedByTags();
  const relatedByCompany = getRelatedByCompany();

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }).map((_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${i < rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`}
      />
    ));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Knowledge Item Relationships</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-6 space-y-6">
          {/* Selected Item Details */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg mb-2">{item.name}</CardTitle>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary">{item.category}</Badge>
                    {item.subCategory && <Badge variant="outline">{item.subCategory}</Badge>}
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    {renderStars(item.rating || 0)}
                    {item.favorite && <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />}
                  </div>
                </div>
                {item.url && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={item.url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {item.description && (
                <p className="text-gray-700 mb-3">{item.description}</p>
              )}
              {item.company && (
                <div className="flex items-center gap-2 mb-2">
                  <Users className="w-4 h-4 text-gray-500" />
                  <span className="text-sm text-gray-600">{item.company}</span>
                </div>
              )}
              {item.tags && item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {item.tags.map((tag, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Related Items by Category */}
          {relatedByCategory.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <Tag className="w-5 h-5" />
                Related by Category ({item.category})
              </h3>
              <div className="space-y-2">
                {relatedByCategory.map((related) => (
                  <div key={related.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium text-sm">{related.name}</div>
                      <div className="text-xs text-gray-500">
                        {related.subCategory && `${related.subCategory} • `}
                        {related.company}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {renderStars(related.rating || 0)}
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-400" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Related Items by Tags */}
          {relatedByTags.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <Tag className="w-5 h-5" />
                Related by Tags
              </h3>
              <div className="space-y-2">
                {relatedByTags.map((related) => (
                  <div key={related.id} className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium text-sm">{related.name}</div>
                      <div className="text-xs text-gray-500">
                        {related.category} • {related.company}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {related.tags?.filter(tag => item.tags?.includes(tag)).slice(0, 3).map((tag, index) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {renderStars(related.rating || 0)}
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-400" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Related Items by Company */}
          {relatedByCompany.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <Users className="w-5 h-5" />
                Related by Company ({item.company})
              </h3>
              <div className="space-y-2">
                {relatedByCompany.map((related) => (
                  <div key={related.id} className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium text-sm">{related.name}</div>
                      <div className="text-xs text-gray-500">
                        {related.category} • {related.subCategory}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {renderStars(related.rating || 0)}
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-400" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Statistics */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Relationship Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-blue-600">{relatedByCategory.length}</div>
                  <div className="text-xs text-gray-500">Same Category</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">{relatedByTags.length}</div>
                  <div className="text-xs text-gray-500">Similar Tags</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600">{relatedByCompany.length}</div>
                  <div className="text-xs text-gray-500">Same Company</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}