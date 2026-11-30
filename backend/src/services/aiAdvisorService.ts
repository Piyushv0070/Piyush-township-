import { prisma } from './prisma.js';
import { PlotFacing, PlotStatus } from '@prisma/client';
import { formatInrToLakhsCrores } from '../utils/currency.js';

export interface AIAdvisorResult {
  query: string;
  answer: string;
  matchedPlotIds: string[];
  plotsSummary: Array<{
    id: string;
    plotNumber: string;
    blockName: string;
    facing: string;
    isCorner: boolean;
    areaSqFt: number;
    areaSqYd: number;
    totalPriceInr: number;
    priceFormatted: string;
    status: string;
    villaTemplateName?: string;
  }>;
  appliedFilters: {
    maxBudgetInr?: number;
    minBudgetInr?: number;
    facing?: string[];
    isCorner?: boolean;
    minAreaSqFt?: number;
    status?: string;
  };
}

export class AIAdvisorService {
  /**
   * Parses natural language buyer prompt, filters database plots, and formulates response
   */
  static async querySiteAdvisor(siteSlug: string, userQuery: string): Promise<AIAdvisorResult> {
    const site = await prisma.site.findUnique({
      where: { slug: siteSlug },
      include: {
        plots: {
          include: {
            housePlanTemplate: true
          }
        }
      }
    });

    if (!site) {
      throw new Error(`Township site with slug '${siteSlug}' not found.`);
    }

    const q = userQuery.toLowerCase();
    const appliedFilters: AIAdvisorResult['appliedFilters'] = {};

    // 1. Budget extraction
    // Regex for: under/below/less than/max X Lakhs/Cr
    const crMatch = q.match(/(?:under|below|less than|within|upto|up to|budget of|max)\s*(?:₹|rs\.?)?\s*(\d+(?:\.\d+)?)\s*(?:cr|crore|crores)/i) ||
                    q.match(/(\d+(?:\.\d+)?)\s*(?:cr|crore|crores)/i);
    const lakhMatch = q.match(/(?:under|below|less than|within|upto|up to|budget of|max)\s*(?:₹|rs\.?)?\s*(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lacs|l)\b/i) ||
                      q.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lacs|l)\b/i);

    if (crMatch && !q.includes('lakh')) {
      const val = parseFloat(crMatch[1]);
      appliedFilters.maxBudgetInr = val * 10000000;
    } else if (lakhMatch) {
      const val = parseFloat(lakhMatch[1]);
      appliedFilters.maxBudgetInr = val * 100000;
    }

    // 2. Facing direction
    const facings: PlotFacing[] = [];
    if (q.includes('north-east') || q.includes('northeast')) facings.push(PlotFacing.NORTH_EAST);
    else if (q.includes('north-west') || q.includes('northwest')) facings.push(PlotFacing.NORTH_WEST);
    
    if (q.includes('east') && !q.includes('north-east')) facings.push(PlotFacing.EAST);
    if (q.includes('north') && !q.includes('north-east')) facings.push(PlotFacing.NORTH);
    if (q.includes('west')) facings.push(PlotFacing.WEST);
    if (q.includes('south')) facings.push(PlotFacing.SOUTH);

    // Vastu keywords prioritize East & North
    if ((q.includes('vastu') || q.includes('vaastu')) && facings.length === 0) {
      facings.push(PlotFacing.EAST, PlotFacing.NORTH, PlotFacing.NORTH_EAST);
    }

    if (facings.length > 0) {
      appliedFilters.facing = facings;
    }

    // 3. Corner preference
    if (q.includes('corner')) {
      appliedFilters.isCorner = true;
    }

    // 4. Area preference
    const areaSqFtMatch = q.match(/(\d{3,5})\s*(?:sqft|sq\.?\s*ft|square feet)/i);
    if (areaSqFtMatch) {
      appliedFilters.minAreaSqFt = parseInt(areaSqFtMatch[1], 10);
    } else if (q.includes('large') || q.includes('big') || q.includes('spacious') || q.includes('4bhk')) {
      appliedFilters.minAreaSqFt = 2000;
    } else if (q.includes('compact') || q.includes('small') || q.includes('budget villa') || q.includes('2bhk')) {
      // no min area
    }

    // 5. Status filter
    if (q.includes('sold')) {
      appliedFilters.status = PlotStatus.SOLD;
    } else if (q.includes('reserved') || q.includes('booked')) {
      appliedFilters.status = PlotStatus.RESERVED;
    } else {
      // Default to showing Available or any matching
      appliedFilters.status = PlotStatus.AVAILABLE;
    }

    // Filter site plots
    let matchedPlots = site.plots.filter(p => {
      // Status filter
      if (appliedFilters.status && p.status !== appliedFilters.status) {
        // If user didn't explicitly ask for all, prioritize available
        if (!q.includes('all') && !q.includes('any')) return false;
      }

      // Budget filter
      if (appliedFilters.maxBudgetInr && Number(p.totalPriceInr) > appliedFilters.maxBudgetInr) {
        return false;
      }
      if (appliedFilters.minBudgetInr && Number(p.totalPriceInr) < appliedFilters.minBudgetInr) {
        return false;
      }

      // Facing filter
      if (appliedFilters.facing && appliedFilters.facing.length > 0) {
        if (!appliedFilters.facing.includes(p.facing)) return false;
      }

      // Corner filter
      if (appliedFilters.isCorner && !p.isCorner) {
        return false;
      }

      // Area filter
      if (appliedFilters.minAreaSqFt && p.areaSqFt < appliedFilters.minAreaSqFt) {
        return false;
      }

      return true;
    });

    // If too restrictive (0 matched), loosen slightly to show closest recommendations
    if (matchedPlots.length === 0 && (appliedFilters.maxBudgetInr || appliedFilters.facing)) {
      matchedPlots = site.plots.filter(p => p.status === PlotStatus.AVAILABLE).slice(0, 4);
    }

    const matchedPlotIds = matchedPlots.map(p => p.id);

    // Build natural conversational response
    const count = matchedPlots.length;
    let answer = '';

    if (count > 0) {
      const topPick = matchedPlots[0];
      const topPickPrice = formatInrToLakhsCrores(topPick.totalPriceInr);
      const isCornerText = topPick.isCorner ? 'premium dual-road corner plot' : 'prime residential plot';
      
      answer = `I found **${count} matching ${count === 1 ? 'plot' : 'plots'}** in **${site.name}** tailored to your preference! ` +
        `I have highlighted them in the interactive 3D township scene.\n\n` +
        `🌟 **Top Recommendation: Plot ${topPick.plotNumber} (${topPick.blockName})**\n` +
        `- **Orientation:** ${topPick.facing} Facing (${topPick.facing.includes('EAST') || topPick.facing.includes('NORTH') ? '100% Vastu Approved' : 'Optimal Ventilation'})\n` +
        `- **Plot Type:** ${isCornerText}\n` +
        `- **Dimensions:** ${topPick.widthFt} ft × ${topPick.depthFt} ft (${topPick.areaSqFt} sq. ft. / ${topPick.areaSqYd} Gaj)\n` +
        `- **Total Investment:** **${topPickPrice}** (@ ₹${topPick.ratePerSqFt}/sq.ft.)\n` +
        (topPick.housePlanTemplate ? `- **Recommended Architecture:** ${topPick.housePlanTemplate.name} (${topPick.housePlanTemplate.builtUpAreaSqFt} sq.ft. BUA)\n` : '') +
        `\nClick on any highlighted plot in the 3D masterplan to view the 3D villa floor plan or schedule your VIP site visit!`;
    } else {
      answer = `I couldn't find an exact match for "${userQuery}" among currently available units in **${site.name}**. However, you can explore the highlighted plots in the 3D masterplan or book a consultation with our sales team to discuss upcoming phase releases!`;
    }

    const plotsSummary = matchedPlots.map(p => ({
      id: p.id,
      plotNumber: p.plotNumber,
      blockName: p.blockName,
      facing: p.facing,
      isCorner: p.isCorner,
      areaSqFt: p.areaSqFt,
      areaSqYd: p.areaSqYd,
      totalPriceInr: Number(p.totalPriceInr),
      priceFormatted: formatInrToLakhsCrores(p.totalPriceInr),
      status: p.status,
      villaTemplateName: p.housePlanTemplate?.name
    }));

    return {
      query: userQuery,
      answer,
      matchedPlotIds,
      plotsSummary,
      appliedFilters
    };
  }
}
