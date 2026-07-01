import * as fuzzball from "fuzzball"

export interface ClusterResult {
  original: string
  clustered: string
  groupId: number
}

export function fuzzyCluster(
  values: string[],
  threshold: number = 80
): ClusterResult[] {
  const results: ClusterResult[] = []
  const clusters: { representative: string; members: string[] }[] = []

  // Sort unique values by length for consistent representative selection
  const uniqueValues = Array.from(new Set(values.filter((v) => v && v.trim() !== "")))
  uniqueValues.sort((a, b) => a.length - b.length)

  // Build cluster map from unique values
  const clusterMap = new Map<string, string>()

  for (const value of uniqueValues) {
    let foundCluster = false

    for (const cluster of clusters) {
      const score = fuzzball.WRatio(value, cluster.representative)
      if (score >= threshold) {
        cluster.members.push(value)
        clusterMap.set(value, cluster.representative)
        foundCluster = true
        break
      }
    }

    if (!foundCluster) {
      clusters.push({ representative: value, members: [value] })
      clusterMap.set(value, value)
    }
  }

  // Map all original values (including duplicates and empties)
  for (const value of values) {
    if (!value || value.trim() === "") {
      results.push({ original: value, clustered: value, groupId: -1 })
      continue
    }

    const representative = clusterMap.get(value) || value
    const groupId = clusters.findIndex((c) => c.representative === representative)
    results.push({ original: value, clustered: representative, groupId })
  }

  return results
}

export function getClusterSummary(results: ClusterResult[]): {
  totalValues: number
  totalClusters: number
  clustersWithMultiple: number
} {
  const validResults = results.filter((r) => r.groupId >= 0)
  const uniqueGroups = new Set(validResults.map((r) => r.groupId))
  const groupCounts = new Map<number, number>()

  for (const r of validResults) {
    groupCounts.set(r.groupId, (groupCounts.get(r.groupId) || 0) + 1)
  }

  const clustersWithMultiple = Array.from(groupCounts.values()).filter((c) => c > 1).length

  return {
    totalValues: validResults.length,
    totalClusters: uniqueGroups.size,
    clustersWithMultiple,
  }
}
