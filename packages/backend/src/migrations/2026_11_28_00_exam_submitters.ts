import { DataTypes, QueryInterface } from 'sequelize'

module.exports = {
  up: async ({ context: queryInterface }: { context: QueryInterface }) => {
    // exam_id refers to tenttiarkisto's exams_exam table, which lives in another database
    await queryInterface.createTable('exam_submitters', {
      exam_id: { type: DataTypes.INTEGER, primaryKey: true },
      user_id: { type: DataTypes.TEXT, allowNull: false },
    })
    await queryInterface.addIndex('exam_submitters', ['user_id'])
  },
  down: async ({ context: queryInterface }: { context: QueryInterface }) => {
    await queryInterface.dropTable('exam_submitters')
  },
}
