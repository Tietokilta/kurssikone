import { Model, DataTypes, Sequelize } from 'sequelize'
import { TENTTIARKISTO_POSTGRES_URL } from '../utils/config'

/**
 * Tenttiarkisto's Django database, shared with the old app during the transition.
 * Never migrate it: Django owns the schema.
 */
export const tenttiarkistoDb = new Sequelize(TENTTIARKISTO_POSTGRES_URL, {
  dialect: 'postgres',
  logging: false,
  dialectOptions:
    process.env.NODE_ENV === 'production'
      ? { ssl: { require: true, rejectUnauthorized: false } }
      : undefined,
})

const options = (tableName: string) => ({
  sequelize: tenttiarkistoDb,
  tableName,
  underscored: true,
  timestamps: false,
})

export class TtCourse extends Model {
  declare id: number
  declare code: string
  declare name: string
}
TtCourse.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    code: { type: DataTypes.STRING(20), allowNull: false },
    name: { type: DataTypes.STRING(100), allowNull: false },
  },
  options('exams_course')
)

export class TtLang extends Model {
  declare id: number
  declare code: string
  declare name: string
}
TtLang.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    code: { type: DataTypes.STRING(3), allowNull: false },
    name: { type: DataTypes.STRING(20), allowNull: false },
  },
  options('exams_lang')
)

export class TtExam extends Model {
  declare id: number
  declare courseId: number
  declare desc: string
  declare examDate: string
  declare dateAdded: string
  declare langId: number
  declare submitterId: number | null
  declare lang?: TtLang
  declare files?: TtExamFile[]
}
TtExam.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    courseId: { type: DataTypes.INTEGER, allowNull: false },
    desc: { type: DataTypes.STRING(100), allowNull: false },
    examDate: { type: DataTypes.DATEONLY, allowNull: false },
    dateAdded: { type: DataTypes.DATEONLY, allowNull: false },
    langId: { type: DataTypes.INTEGER, allowNull: false },
    // Django auth user; KurssiKone uploads leave it null and track owners in exam_submitters
    submitterId: { type: DataTypes.INTEGER, allowNull: true },
  },
  options('exams_exam')
)

export class TtExamFile extends Model {
  declare id: number
  declare examId: number
  declare examFile: string
}
TtExamFile.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    examId: { type: DataTypes.INTEGER, allowNull: false },
    examFile: { type: DataTypes.STRING(100), allowNull: false },
  },
  options('exams_examfile')
)

TtExam.belongsTo(TtLang, { foreignKey: 'langId', as: 'lang' })
TtExam.hasMany(TtExamFile, { foreignKey: 'examId', as: 'files' })
