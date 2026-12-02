import { Model, DataTypes } from 'sequelize'
import { sequelize } from '../utils/db'

/** Owner of an exam uploaded through KurssiKone. The exam itself lives in tenttiarkisto's DB. */
class ExamSubmitter extends Model {
  declare examId: number
  /** Hash of the uploader's user ID. */
  declare userId: string
}

ExamSubmitter.init(
  {
    examId: { type: DataTypes.INTEGER, primaryKey: true },
    userId: { type: DataTypes.TEXT, allowNull: false },
  },
  {
    sequelize,
    underscored: true,
    timestamps: false,
    modelName: 'examSubmitter',
    tableName: 'exam_submitters',
  }
)

export { ExamSubmitter }
