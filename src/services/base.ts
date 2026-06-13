import { db } from '@/firebase/config'
import { collection, query, where, type QueryConstraint } from 'firebase/firestore'

export abstract class BaseService {
  protected static readonly db = db

  protected static orgQuery(col: string, orgId: string, ...extra: QueryConstraint[]) {
    return query(collection(db, col), where('organizationId', '==', orgId), ...extra)
  }
}
