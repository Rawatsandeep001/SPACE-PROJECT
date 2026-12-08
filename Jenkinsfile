        stage('Update GitHub Manifest') {
            steps {
                withCredentials([string(
                    credentialsId: 'github-token',
                    variable: 'GITHUB_TOKEN'
                )]) {
                    sh '''
                        set +x

                        git config user.name "Jenkins"
                        git config user.email "jenkins@localhost"

                        sed -i "s|image: .*space-science:.*|image: ${DOCKER_REGISTRY}/${IMAGE_NAME}:${BUILD_NUMBER}|" deployment.yaml

                        git add deployment.yaml

                        if ! git diff --cached --quiet; then
                            git commit -m "Update Space Science image to ${BUILD_NUMBER}"

                            git -c http.extraheader="AUTHORIZATION: basic $(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 -w0)" push origin HEAD:main
                        else
                            echo "Manifest already has this image tag."
                        fi
                    '''
                }
            }
        }

    }

    post {
        failure {
            script {
                if (env.PREVIOUS_IMAGE?.trim()) {
                    echo "Rolling back to previous image: ${env.PREVIOUS_IMAGE}"

                    sh '''
                        docker rm -f space-science || true

                        docker run -d \
                            --name space-science \
                            -p 8090:80 \
                            --restart unless-stopped \
                            "$PREVIOUS_IMAGE"
                    '''

                    echo "Rollback command completed."

                } else {
                    echo "No previous image available. Rollback skipped."
                }
            }
        }

        success {
            echo 'Pipeline completed successfully!'
        }
    }
}
